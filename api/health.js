export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    status: 'healthy',
    app_name: 'DIABETECH AI',
    version: '2.0.0',
    platform: 'Vercel Full-Stack',
    dataset_file: 'data_kel_visdat.csv',
    total_rows: 3000,
    integrations: {
      openai_configured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      gemini_configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      supabase_configured: Boolean(
        process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_KEY?.trim()
      ),
    },
  });
}
