import { PrismaClient } from '@prisma/client';
import { Role, Status } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Setores padrão
  const setores = [
    { nome: 'Infraestrutura', email: 'infraestrutura@prefeitura.gov.br' },
    { nome: 'Saúde', email: 'saude@prefeitura.gov.br' },
    { nome: 'Educação', email: 'educacao@prefeitura.gov.br' },
    { nome: 'Transporte', email: 'transporte@prefeitura.gov.br' },
    { nome: 'Meio Ambiente', email: 'meioambiente@prefeitura.gov.br' },
    { nome: 'Iluminação', email: 'iluminacao@prefeitura.gov.br' },
    { nome: 'Outros', email: 'outros@prefeitura.gov.br' },
  ];

  for (const setor of setores) {
    await prisma.setor.upsert({
      where: { email: setor.email },
      update: {},
      create: setor,
    });
  }

  // Admin padrão
  const senhaHash = await bcrypt.hash('Admin@123', 12);
  await prisma.usuario.upsert({
    where: { email: 'admin@prefeitura.gov.br' },
    update: {},
    create: {
      nome: 'Administrador',
      email: 'admin@prefeitura.gov.br',
      senha: senhaHash,
      role: Role.ADMIN,
    },
  });

  // SLAs por categoria
  const slas = [
    { categoria: 'Infraestrutura', prazoDias: 30 },
    { categoria: 'Saúde', prazoDias: 15 },
    { categoria: 'Educação', prazoDias: 20 },
    { categoria: 'Transporte', prazoDias: 25 },
    { categoria: 'Meio Ambiente', prazoDias: 30 },
    { categoria: 'Iluminação', prazoDias: 10 },
    { categoria: 'Outros', prazoDias: 30 },
  ];

  for (const sla of slas) {
    await prisma.configuracaoSLA.upsert({
      where: { categoria: sla.categoria },
      update: {},
      create: sla,
    });
  }

  console.log('Seed concluído com sucesso!');
  console.log('Admin: admin@prefeitura.gov.br / Admin@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
