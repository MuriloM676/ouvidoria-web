import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface EmailConfirmacaoParams {
  to: string;
  nomeCidadao: string;
  protocolo: string;
  categoria: string;
  prazo: Date;
}

interface EmailStatusParams {
  to: string;
  nomeCidadao: string;
  protocolo: string;
  novoStatus: string;
  descricao: string;
}

const STATUS_LABEL: Record<string, string> = {
  ABERTO: 'Aberto',
  EM_ANALISE: 'Em Análise',
  ENCAMINHADO: 'Encaminhado',
  EM_ATENDIMENTO: 'Em Atendimento',
  RESOLVIDO: 'Resolvido',
  INDEFERIDO: 'Indeferido',
};

export async function enviarEmailConfirmacao(params: EmailConfirmacaoParams): Promise<void> {
  const { to, nomeCidadao, protocolo, categoria, prazo } = params;

  const prazoFormatado = prazo.toLocaleDateString('pt-BR');

  await transporter.sendMail({
    from: `"Ouvidoria Municipal" <${process.env.SMTP_FROM || 'ouvidoria@prefeitura.gov.br'}>`,
    to,
    subject: `[${protocolo}] Chamado registrado com sucesso`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1e40af; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">Ouvidoria Municipal</h1>
        </div>
        <div style="padding: 30px; background-color: #f9fafb;">
          <h2 style="color: #1e40af;">Chamado Registrado!</h2>
          <p>Olá, <strong>${nomeCidadao}</strong>!</p>
          <p>Seu chamado foi registrado com sucesso em nosso sistema. Abaixo estão os detalhes:</p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; border-left: 4px solid #1e40af; margin: 20px 0;">
            <p><strong>Protocolo:</strong> <span style="font-size: 18px; color: #1e40af;">${protocolo}</span></p>
            <p><strong>Categoria:</strong> ${categoria}</p>
            <p><strong>Status:</strong> Aberto</p>
            <p><strong>Prazo de atendimento:</strong> ${prazoFormatado}</p>
          </div>
          
          <p>Guarde o número do protocolo para acompanhar o andamento da sua manifestação.</p>
          <p>Você pode acompanhar seu chamado acessando o portal da ouvidoria com seu CPF e o número do protocolo.</p>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px;">
            <p>Esta é uma mensagem automática. Por favor, não responda a este e-mail.</p>
            <p>Prefeitura Municipal — Ouvidoria Digital</p>
          </div>
        </div>
      </div>
    `,
  });
}

export async function enviarEmailAtualizacaoStatus(params: EmailStatusParams): Promise<void> {
  const { to, nomeCidadao, protocolo, novoStatus, descricao } = params;
  const statusLabel = STATUS_LABEL[novoStatus] || novoStatus;

  await transporter.sendMail({
    from: `"Ouvidoria Municipal" <${process.env.SMTP_FROM || 'ouvidoria@prefeitura.gov.br'}>`,
    to,
    subject: `[${protocolo}] Atualização do seu chamado — ${statusLabel}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1e40af; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">Ouvidoria Municipal</h1>
        </div>
        <div style="padding: 30px; background-color: #f9fafb;">
          <h2 style="color: #1e40af;">Atualização do Chamado</h2>
          <p>Olá, <strong>${nomeCidadao}</strong>!</p>
          <p>Houve uma atualização no seu chamado:</p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; border-left: 4px solid #1e40af; margin: 20px 0;">
            <p><strong>Protocolo:</strong> ${protocolo}</p>
            <p><strong>Novo Status:</strong> <span style="color: #1e40af; font-weight: bold;">${statusLabel}</span></p>
            <p><strong>Mensagem:</strong> ${descricao}</p>
          </div>
          
          <p>Acesse o portal da ouvidoria para ver mais detalhes usando seu CPF e o número do protocolo.</p>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px;">
            <p>Esta é uma mensagem automática. Por favor, não responda a este e-mail.</p>
            <p>Prefeitura Municipal — Ouvidoria Digital</p>
          </div>
        </div>
      </div>
    `,
  });
}
