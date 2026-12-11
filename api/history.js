export default async function handler(req, res) {
  const sbUrl = process.env.SUPABASE_URL?.trim()?.replace(/\/+$/, '');
  const sbKey = process.env.SUPABASE_KEY?.trim();

  if (!sbUrl || !sbKey) {
    return res.status(200).json({
      mode: 'browser-local',
      configured: false,
      items: [],
    });
  }

  const headers = {
    apikey: sbKey,
    Authorization: `Bearer ${sbKey}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };

  try {
    if (req.method === 'GET') {
      const createdBy = req.query?.created_by;
      const filter = createdBy ? `&created_by=eq.${encodeURIComponent(createdBy)}` : '';
      const resp = await fetch(
        `${sbUrl}/rest/v1/predictions?select=*&order=id.desc&limit=500${filter}`,
        { headers }
      );
      if (!resp.ok) {
        return res.status(200).json({ mode: 'browser-local', configured: false, items: [] });
      }
      const items = await resp.json();
      return res.status(200).json({ mode: 'supabase', configured: true, items });
    }

    if (req.method === 'POST') {
      const payload = req.body;
      const resp = await fetch(`${sbUrl}/rest/v1/predictions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        return res.status(502).json({ error: 'Failed to persist to Supabase' });
      }
      const saved = await resp.json();
      return res.status(201).json({ mode: 'supabase', saved });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id;
      const createdBy = req.query?.created_by;
      let target = `${sbUrl}/rest/v1/predictions?id=gt.0`;
      if (id) target = `${sbUrl}/rest/v1/predictions?id=eq.${encodeURIComponent(id)}`;
      else if (createdBy)
        target = `${sbUrl}/rest/v1/predictions?created_by=eq.${encodeURIComponent(createdBy)}`;
      const resp = await fetch(target, { method: 'DELETE', headers });
      return res.status(200).json({ ok: resp.ok });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(200).json({
      mode: 'browser-local',
      configured: false,
      items: [],
      warning: String(err?.message || err),
    });
  }
}
