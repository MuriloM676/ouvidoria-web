# Ouvidoria Digital — Prefeitura Municipal

Sistema web completo de Ouvidoria Digital para gestão de manifestações de cidadãos.

## Stack

| Camada   | Tecnologia                                              |
|----------|---------------------------------------------------------|
| Backend  | Node.js + Express + TypeScript + Prisma + PostgreSQL    |
| Filas    | BullMQ + Redis                                          |
| Email    | Nodemailer                                              |
| Auth     | JWT                                                     |
| Frontend | React + Vite + TailwindCSS + React Query + React Router |

---

## Início Rápido (Desenvolvimento)

### Pré-requisitos
- Node.js 20+
- PostgreSQL 14+
- Redis 7+

### 1. Backend

```bash
cd backend

# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais do banco, Redis e SMTP

# Gerar cliente Prisma e rodar migrations
npm run db:generate
npm run db:migrate

# Popular banco com dados iniciais (setores, admin, SLAs)
npm run db:seed

# Iniciar servidor em modo desenvolvimento
npm run dev
```

O backend estará disponível em `http://localhost:3333`.

**Credencial admin padrão (após seed):**
- Email: `admin@prefeitura.gov.br`
- Senha: `Admin@123`

### 2. Frontend

```bash
cd frontend

# Instalar dependências
npm install

# Iniciar em modo desenvolvimento
npm run dev
```

O frontend estará disponível em `http://localhost:5173`.

---

## Docker (Produção)

```bash
# Na raiz do projeto
cp .env.example .env
# Edite .env com suas configurações de produção

docker compose up -d

# Executar seed no container do backend (primeira vez)
docker exec ouvidoria_backend npx tsx prisma/seed.ts
```

Serviços:
- Frontend: `http://localhost:80`
- Backend API: `http://localhost:3333`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

---

## Estrutura do Projeto

```
ouvidoria-web/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Schema do banco de dados
│   │   └── seed.ts              # Dados iniciais
│   └── src/
│       ├── app.ts               # Entry point Express
│       ├── controllers/         # Handlers HTTP
│       ├── routes/              # Definição de rotas
│       ├── services/            # Regras de negócio
│       ├── middlewares/         # Auth, upload, erros
│       ├── jobs/                # Worker BullMQ (emails)
│       └── lib/                 # Prisma client, Redis
│
└── frontend/
    └── src/
        ├── App.tsx              # Router principal
        ├── main.tsx             # Entry point React
        ├── pages/
        │   ├── portal/          # Portal do Cidadão (público)
        │   │   ├── AbrirChamado.tsx
        │   │   └── AcompanharChamado.tsx
        │   └── painel/          # Painel Interno (autenticado)
        │       ├── Login.tsx
        │       ├── Dashboard.tsx
        │       ├── Chamados.tsx
        │       ├── ChamadoDetalhe.tsx
        │       └── admin/
        │           ├── AdminSetores.tsx
        │           ├── AdminUsuarios.tsx
        │           └── AdminSLAs.tsx
        ├── components/
        │   ├── layouts/
        │   │   ├── PortalLayout.tsx
        │   │   └── PainelLayout.tsx
        │   └── StatusBadge.tsx
        ├── hooks/
        │   ├── useAuth.tsx
        │   ├── useChamados.ts
        │   └── useAdmin.ts
        ├── services/
        │   └── api.ts           # Axios + tipos
        └── utils/
            └── cpf.ts           # Validação de CPF
```

---

## Rotas da API

### Públicas
| Método | Rota                          | Descrição                   |
|--------|-------------------------------|-----------------------------|
| POST   | `/api/chamados`               | Abrir chamado (multipart)   |
| GET    | `/api/chamados/acompanhar`    | Buscar por CPF + protocolo  |
| GET    | `/api/health`                 | Health check                |

### Autenticadas (Bearer JWT)
| Método | Rota                              | Descrição                    |
|--------|-----------------------------------|------------------------------|
| POST   | `/api/auth/login`                 | Autenticar servidor          |
| GET    | `/api/auth/me`                    | Perfil do usuário logado     |
| GET    | `/api/chamados`                   | Listar chamados (com filtros)|
| GET    | `/api/chamados/dashboard`         | Métricas do dashboard        |
| GET    | `/api/chamados/exportar-csv`      | Exportar CSV (Admin)         |
| GET    | `/api/chamados/:id`               | Detalhe do chamado           |
| PATCH  | `/api/chamados/:id/status`        | Atualizar status             |
| PATCH  | `/api/chamados/:id/encaminhar`    | Encaminhar para setor        |

### Admin (role ADMIN)
| Método | Rota                    | Descrição          |
|--------|-------------------------|--------------------|
| GET    | `/api/admin/setores`    | Listar setores     |
| POST   | `/api/admin/setores`    | Criar setor        |
| PUT    | `/api/admin/setores/:id`| Atualizar setor    |
| DELETE | `/api/admin/setores/:id`| Excluir setor      |
| GET    | `/api/admin/usuarios`   | Listar usuários    |
| POST   | `/api/admin/usuarios`   | Criar usuário      |
| PUT    | `/api/admin/usuarios/:id`| Atualizar usuário |
| DELETE | `/api/admin/usuarios/:id`| Excluir usuário   |
| GET    | `/api/admin/slas`       | Listar SLAs        |
| PUT    | `/api/admin/slas/:id`   | Atualizar SLA      |

---

## Regras de Negócio

- **Protocolo**: formato `OUV-{ANO}-{SEQUENCIAL 5 dígitos}` (ex: `OUV-2024-00001`)
- **SLA**: prazo configurável por categoria (padrão 30 dias corridos)
- **Notificações**: email automático a cada mudança de status pública
- **Notas internas**: historicos com `publica: false` não são visíveis ao cidadão
- **Permissões**: servidores só acessam chamados do seu setor; admins têm acesso total
- **CPF**: validado com algoritmo de dígitos verificadores (frontend e backend)
- **Uploads**: máx. 3 arquivos de até 5MB cada por chamado
- **Formatos aceitos**: imagens (JPEG, PNG, GIF, WebP), PDF, DOC/DOCX
