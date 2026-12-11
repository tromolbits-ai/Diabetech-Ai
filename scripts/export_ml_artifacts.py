"""Export authentic dataset, 4 trained ML pipelines, and evaluation artifacts to JSON for Vercel."""

import json
from datetime import datetime
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATASET_PATH = PROJECT_ROOT / "dataset" / "data_kel_visdat.csv"
PUBLIC_DATA_DIR = PROJECT_ROOT / "public" / "data"
TRAINED_MODELS_DIR = PROJECT_ROOT / "trained_models"

FEATURE_COLUMNS = [
    "Pregnancies",
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age",
]
TARGET_COLUMN = "Outcome"
ALL_COLUMNS = FEATURE_COLUMNS + [TARGET_COLUMN]
RANDOM_STATE = 42


def serialize_tree(tree) -> list:
    """Compact flat node representation: [prob1] for leaf, [feat, thresh, left, right] for split."""
    nodes = []
    for i in range(tree.node_count):
        feat = int(tree.feature[i])
        if feat < 0:
            v = tree.value[i][0]
            total = float(v[0] + v[1])
            p1 = round(float(v[1] / total), 6) if total > 0 else 0.0
            nodes.append([p1])
        else:
            nodes.append(
                [
                    feat,
                    round(float(tree.threshold[i]), 9),
                    int(tree.children_left[i]),
                    int(tree.children_right[i]),
                ]
            )
    return nodes


def main() -> None:
    PUBLIC_DATA_DIR.mkdir(parents=True, exist_ok=True)
    TRAINED_MODELS_DIR.mkdir(parents=True, exist_ok=True)

    df = pd.read_csv(DATASET_PATH)[ALL_COLUMNS].copy()
    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=RANDOM_STATE, stratify=y
    )
    cv = StratifiedKFold(n_splits=10, shuffle=True, random_state=RANDOM_STATE)
    scoring = {
        "accuracy": "accuracy",
        "precision": "precision",
        "recall": "recall",
        "f1": "f1",
        "roc_auc": "roc_auc",
    }

    specs = {
        "svm": {
            "key": "svm",
            "name": "Support Vector Machine",
            "short_name": "SVM (RBF)",
            "desc": "SVC kernel RBF + StandardScaler dalam Pipeline untuk pemisahan batas non-linier.",
            "factory": lambda: Pipeline(
                [
                    ("scaler", StandardScaler()),
                    ("clf", SVC(kernel="rbf", probability=True, random_state=RANDOM_STATE)),
                ]
            ),
        },
        "naive_bayes": {
            "key": "naive_bayes",
            "name": "Gaussian Naive Bayes",
            "short_name": "Naive Bayes",
            "desc": "GaussianNB + StandardScaler dalam Pipeline probabilistik berbasis Teorema Bayes.",
            "factory": lambda: Pipeline(
                [
                    ("scaler", StandardScaler()),
                    ("clf", GaussianNB()),
                ]
            ),
        },
        "decision_tree": {
            "key": "decision_tree",
            "name": "Decision Tree",
            "short_name": "Decision Tree",
            "desc": "DecisionTreeClassifier berbasis pemisahan Gini Impurity dalam Pipeline.",
            "factory": lambda: Pipeline(
                [
                    ("scaler", StandardScaler()),
                    ("clf", DecisionTreeClassifier(random_state=RANDOM_STATE)),
                ]
            ),
        },
        "random_forest": {
            "key": "random_forest",
            "name": "Random Forest",
            "short_name": "Random Forest",
            "desc": "Ensemble 200 Decision Tree (bagging) dengan random_state konsisten.",
            "factory": lambda: Pipeline(
                [
                    ("scaler", StandardScaler()),
                    ("clf", RandomForestClassifier(n_estimators=200, random_state=RANDOM_STATE, n_jobs=1)),
                ]
            ),
        },
    }

    models_results = []
    roc_curves = []
    pr_curves = []
    perm_importance = {}
    exported_weights = {"features": FEATURE_COLUMNS, "models": {}}

    for key, spec in specs.items():
        cv_pipe = spec["factory"]()
        cv_scores = cross_validate(cv_pipe, X, y, cv=cv, scoring=scoring, n_jobs=1)

        pipe = spec["factory"]()
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)
        y_prob = pipe.predict_proba(X_test)[:, 1]

        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, zero_division=0))
        rec = float(recall_score(y_test, y_pred, zero_division=0))
        f1 = float(f1_score(y_test, y_pred, zero_division=0))
        auc = float(roc_auc_score(y_test, y_prob))

        cv_acc = float(np.mean(cv_scores["test_accuracy"]))
        cv_prec = float(np.mean(cv_scores["test_precision"]))
        cv_rec = float(np.mean(cv_scores["test_recall"]))
        cv_f1 = float(np.mean(cv_scores["test_f1"]))
        cv_auc = float(np.mean(cv_scores["test_roc_auc"]))

        cm = confusion_matrix(y_test, y_pred)
        tn, fp, fn, tp = [int(v) for v in cm.ravel()]
        report = classification_report(
            y_test,
            y_pred,
            target_names=["Outcome 0", "Outcome 1"],
            output_dict=True,
            zero_division=0,
        )

        multicriteria = (
            0.35 * ((f1 + cv_f1) / 2.0)
            + 0.30 * ((rec + cv_rec) / 2.0)
            + 0.20 * ((prec + cv_prec) / 2.0)
            + 0.15 * ((acc + cv_acc) / 2.0)
        )

        clf = pipe.named_steps["clf"]
        scaler = pipe.named_steps["scaler"]

        feat_imp = None
        if hasattr(clf, "feature_importances_"):
            feat_imp = [
                {"feature": col, "importance": round(float(imp), 4)}
                for col, imp in sorted(
                    zip(FEATURE_COLUMNS, clf.feature_importances_),
                    key=lambda x: x[1],
                    reverse=True,
                )
            ]

        # ROC & PR curves (subsample smoothly if very dense)
        fpr, tpr, _ = roc_curve(y_test, y_prob)
        roc_curves.append(
            {
                "key": key,
                "name": spec["short_name"],
                "fpr": [round(float(v), 4) for v in fpr],
                "tpr": [round(float(v), 4) for v in tpr],
                "auc": round(auc * 100, 2),
            }
        )

        prec_arr, rec_arr, _ = precision_recall_curve(y_test, y_prob)
        ap = float(average_precision_score(y_test, y_prob))
        # Downsample PR curve to <= 120 points for lightweight UI rendering
        step = max(1, len(prec_arr) // 120)
        pr_curves.append(
            {
                "key": key,
                "name": spec["short_name"],
                "precision": [round(float(v), 4) for v in prec_arr[::step]],
                "recall": [round(float(v), 4) for v in rec_arr[::step]],
                "ap": round(ap * 100, 2),
            }
        )

        perm = permutation_importance(
            pipe, X_test, y_test, n_repeats=5, random_state=RANDOM_STATE, scoring="f1", n_jobs=1
        )
        perm_importance[key] = [
            {
                "feature": col,
                "importance": round(float(imp), 4),
                "std": round(float(std), 4),
            }
            for col, imp, std in sorted(
                zip(FEATURE_COLUMNS, perm.importances_mean, perm.importances_std),
                key=lambda item: item[1],
                reverse=True,
            )
        ]

        # Serialize weights for pure JS inference
        scaler_json = {
            "mean": [round(float(v), 8) for v in scaler.mean_],
            "scale": [round(float(v), 8) for v in scaler.scale_],
        }
        if key == "svm":
            exported_weights["models"][key] = {
                "type": "svm_rbf",
                "scaler": scaler_json,
                "gamma": float(clf._gamma),
                "intercept": float(clf.intercept_[0]),
                "dual_coef": [round(float(v), 8) for v in clf.dual_coef_[0]],
                "support_vectors": [[round(float(x), 6) for x in row] for row in clf.support_vectors_],
                "probA": float(clf.probA_[0]),
                "probB": float(clf.probB_[0]),
            }
        elif key == "naive_bayes":
            exported_weights["models"][key] = {
                "type": "gaussian_nb",
                "scaler": scaler_json,
                "class_prior": [float(v) for v in clf.class_prior_],
                "theta": [[round(float(x), 8) for x in row] for row in clf.theta_],
                "var": [[round(float(x), 8) for x in row] for row in clf.var_],
            }
        elif key == "decision_tree":
            exported_weights["models"][key] = {
                "type": "decision_tree",
                "scaler": scaler_json,
                "nodes": serialize_tree(clf.tree_),
            }
        elif key == "random_forest":
            exported_weights["models"][key] = {
                "type": "random_forest",
                "scaler": scaler_json,
                "trees": [serialize_tree(est.tree_) for est in clf.estimators_],
            }

        # Save 5 verification test cases for parity testing in JS
        if key == "svm":
            sample_X = X_test.iloc[:5]
            exported_weights["parity_samples"] = {
                "inputs": sample_X.to_dict(orient="records"),
            }
        exported_weights["parity_samples"][key] = {
            "pred": [int(v) for v in pipe.predict(X_test.iloc[:5])],
            "prob1": [round(float(v), 6) for v in pipe.predict_proba(X_test.iloc[:5])[:, 1]],
        }

        models_results.append(
            {
                "key": key,
                "name": spec["name"],
                "short_name": spec["short_name"],
                "algorithm_desc": spec["desc"],
                "test_metrics": {
                    "accuracy": round(acc * 100, 2),
                    "precision": round(prec * 100, 2),
                    "recall": round(rec * 100, 2),
                    "f1_score": round(f1 * 100, 2),
                    "roc_auc": round(auc * 100, 2),
                },
                "cv_metrics": {
                    "accuracy_mean": round(cv_acc * 100, 2),
                    "accuracy_std": round(float(np.std(cv_scores["test_accuracy"])) * 100, 2),
                    "precision_mean": round(cv_prec * 100, 2),
                    "precision_std": round(float(np.std(cv_scores["test_precision"])) * 100, 2),
                    "recall_mean": round(cv_rec * 100, 2),
                    "recall_std": round(float(np.std(cv_scores["test_recall"])) * 100, 2),
                    "f1_mean": round(cv_f1 * 100, 2),
                    "f1_std": round(float(np.std(cv_scores["test_f1"])) * 100, 2),
                    "roc_auc_mean": round(cv_auc * 100, 2),
                },
                "multicriteria_score": round(multicriteria * 100, 2),
                "confusion_matrix": {
                    "tn": tn,
                    "fp": fp,
                    "fn": fn,
                    "tp": tp,
                    "matrix": [[tn, fp], [fn, tp]],
                },
                "classification_report": report,
                "feature_importance": feat_imp,
            }
        )

    ranked = sorted(models_results, key=lambda x: x["multicriteria_score"], reverse=True)
    best = ranked[0]
    best_acc = max(models_results, key=lambda m: m["test_metrics"]["accuracy"])
    best_rec = max(models_results, key=lambda m: m["test_metrics"]["recall"])
    best_f1 = max(models_results, key=lambda m: m["test_metrics"]["f1_score"])

    interpretation = (
        f"Berdasarkan evaluasi multikriteria (gabungan hold-out 80/20 dan Stratified 10-Fold CV dengan bobot "
        f"35% F1-Score, 30% Recall kelas positif, 20% Precision, dan 15% Accuracy), model terbaik adalah "
        f"{best['name']} dengan skor komposit {best['multicriteria_score']}%. "
        f"Pada uji hold-out (n={len(y_test)}), {best['name']} meraih Accuracy {best['test_metrics']['accuracy']}%, "
        f"Precision {best['test_metrics']['precision']}%, Recall {best['test_metrics']['recall']}%, dan F1-Score {best['test_metrics']['f1_score']}% "
        f"(10-Fold CV Accuracy {best['cv_metrics']['accuracy_mean']}%, F1-Score {best['cv_metrics']['f1_mean']}%)."
    )

    metadata = {
        "trained_at": datetime.now().isoformat(timespec="seconds"),
        "random_state": RANDOM_STATE,
        "dataset_rows": int(len(df)),
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "cv_folds": 10,
        "split_strategy": "Stratified 80/20 Train-Test Split + Stratified 10-Fold Cross-Validation",
        "best_model": {
            "key": best["key"],
            "name": best["name"],
            "short_name": best["short_name"],
            "multicriteria_score": best["multicriteria_score"],
            "test_metrics": best["test_metrics"],
            "cv_metrics": best["cv_metrics"],
        },
        "leaders": {
            "best_multicriteria": best["name"],
            "best_accuracy": {"name": best_acc["name"], "value": best_acc["test_metrics"]["accuracy"]},
            "best_recall": {"name": best_rec["name"], "value": best_rec["test_metrics"]["recall"]},
            "best_f1": {"name": best_f1["name"], "value": best_f1["test_metrics"]["f1_score"]},
        },
        "models": models_results,
        "interpretation": interpretation,
        "roc_curves": roc_curves,
        "pr_curves": pr_curves,
        "permutation_importance": perm_importance,
    }

    # Write compact JSON files to public/data/
    with open(PUBLIC_DATA_DIR / "evaluation_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, separators=(",", ":"), ensure_ascii=False)

    with open(PUBLIC_DATA_DIR / "ml_models.json", "w", encoding="utf-8") as f:
        json.dump(exported_weights, f, separators=(",", ":"), ensure_ascii=False)

    # Compact array-of-arrays format for dataset (very small!)
    dataset_payload = {
        "file": "data_kel_visdat.csv",
        "columns": ALL_COLUMNS,
        "rows": df.values.tolist(),
    }
    with open(PUBLIC_DATA_DIR / "dataset.json", "w", encoding="utf-8") as f:
        json.dump(dataset_payload, f, separators=(",", ":"), ensure_ascii=False)

    # Also update trained_models/evaluation_metadata.json
    with open(TRAINED_MODELS_DIR / "evaluation_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2, ensure_ascii=False)

    for p in PUBLIC_DATA_DIR.glob("*.json"):
        print(f"{p.name}: {p.stat().st_size / 1024:.1f} KB")
    print("Best model:", best["name"], "Multicriteria:", best["multicriteria_score"])


if __name__ == "__main__":
    main()
