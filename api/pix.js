export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const mpToken = process.env.MP_ACCESS_TOKEN;
  const { acao, valor, concurso, nivel, email, payment_id } = req.body;

  try {
    if (acao === 'criar') {
      const response = await fetch('https://mercadopago.com', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${mpToken}`,
          'Content-Type': 'application/json',
          'X-Idempotency-Key': crypto.randomUUID()
        },
        body: JSON.stringify({
          transaction_amount: Number(valor),
          description: `QSL Militar - ${concurso} (${nivel})`,
          payment_method_id: 'pix',
          payer: { email: email || 'aluno@qslmilitar.com.br' }
        })
      });

      const data = await response.json();
      return res.status(200).json({
        id: data.id,
        qr_code: data.point_of_interaction?.transaction_data?.qr_code,
        qr_code_base64: data.point_of_interaction?.transaction_data?.qr_code_base64
      });
    }

    if (acao === 'verificar') {
      const checkRes = await fetch(`https://mercadopago.com{payment_id}`, {
        headers: { 'Authorization': `Bearer ${mpToken}` }
      });
      const checkData = await checkRes.json();

      return res.status(200).json({
        pago: checkData.status === 'approved',
        status: checkData.status
      });
    }

    return res.status(400).json({ error: 'Ação inválida' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
