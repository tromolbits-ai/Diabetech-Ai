const HISTORY_KEY = 'diabetech-predictions-v2';
const CHAT_KEY = 'diabetech-chat-v2';

export function getLocalPredictions() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function loadPredictionHistory() {
  try {
    const resp = await fetch('/api/history');
    if (resp.ok) {
      const data = await resp.json();
      if (data?.configured && Array.isArray(data.items)) {
        return { mode: 'supabase', items: data.items };
      }
    }
  } catch {
    // fallback to browser localStorage
  }
  return { mode: 'browser-local', items: getLocalPredictions() };
}

export async function savePredictionRecord(result, patientLabel = '') {
  const inp = result.input;
  const byKey = Object.fromEntries(result.models.map((m) => [m.key, m]));
  const prim = result.primary_model;

  const record = {
    id: Date.now(),
    prediction_code: result.prediction_code,
    created_at: result.created_at,
    pregnancies: inp.Pregnancies,
    glucose: inp.Glucose,
    blood_pressure: inp.BloodPressure,
    skin_thickness: inp.SkinThickness,
    insulin: inp.Insulin,
    bmi: inp.BMI,
    diabetes_pedigree_function: inp.DiabetesPedigreeFunction,
    age: inp.Age,
    svm_prediction: byKey.svm.prediction,
    svm_probability: byKey.svm.probability_positive,
    nb_prediction: byKey.naive_bayes.prediction,
    nb_probability: byKey.naive_bayes.probability_positive,
    dt_prediction: byKey.decision_tree.prediction,
    dt_probability: byKey.decision_tree.probability_positive,
    rf_prediction: byKey.random_forest.prediction,
    rf_probability: byKey.random_forest.probability_positive,
    primary_model: prim.name,
    primary_prediction: prim.prediction,
    primary_probability: prim.probability_positive,
    consensus: result.consensus,
    explanation: result.explanation,
    created_by: 'researcher',
    patient_label: (patientLabel || '').trim(),
  };

  const existing = getLocalPredictions();
  localStorage.setItem(HISTORY_KEY, JSON.stringify([record, ...existing]));

  try {
    const { id: _localId, ...sbPayload } = record;
    await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sbPayload),
    });
  } catch {
    // localStorage mirror remains saved
  }
  return record;
}

export async function deletePredictionRecord(id) {
  const existing = getLocalPredictions().filter((r) => r.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(existing));
  try {
    await fetch(`/api/history?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // ignore
  }
}

export async function clearAllPredictionHistory() {
  localStorage.removeItem(HISTORY_KEY);
  try {
    await fetch('/api/history', { method: 'DELETE' });
  } catch {
    // ignore
  }
}

export function loadChatMessages() {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveChatMessages(messages = []) {
  localStorage.setItem(CHAT_KEY, JSON.stringify(messages));
}

export function clearChatMessages() {
  localStorage.removeItem(CHAT_KEY);
}
