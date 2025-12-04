# 🚀 Como Subir o Projeto no GitHub

## Passo 1: Criar Repositório no GitHub

1. Acesse https://github.com/new
2. Preencha as informações:
   - **Repository name**: `wa-havan-api` (ou nome de sua preferência)
   - **Description**: "Node.js API for webhook processing and Google Sheets integration"
   - **Public** ou **Private** (sua escolha)
   - ❌ **NÃO** marque "Add a README file"
   - ❌ **NÃO** adicione .gitignore (já temos)
   - ❌ **NÃO** escolha licença por enquanto (já temos)
3. Clique em **Create repository**

## Passo 2: Preparar o Projeto Local

### Verificar Status do Git

```bash
# Verificar se já é um repositório Git
git status
```

Se o comando retornar erro "not a git repository", execute:

```bash
# Inicializar repositório Git
git init
```

### Verificar Arquivos Sensíveis

⚠️ **IMPORTANTE**: Certifique-se que o arquivo `.env` **NÃO** será enviado ao GitHub:

```bash
# Verificar se .env está no .gitignore
cat .gitignore | grep "\.env"
```

Deve aparecer `.env` na lista. ✅ Já está configurado!

## Passo 3: Fazer o Primeiro Commit

```bash
# Adicionar todos os arquivos
git add .

# Verificar o que será commitado
git status

# Fazer o commit
git commit -m "feat: initial commit - API with Google Sheets integration

- Node.js + TypeScript Express API
- Google Sheets integration with POST to Apps Script
- Webhook processing and document management
- MongoDB integration
- Token authentication and rate limiting
- Docker and CI/CD setup"
```

## Passo 4: Conectar ao GitHub

### Opção A: HTTPS (Recomendado para iniciantes)

```bash
# Adicionar repositório remoto (substitua SEU_USUARIO e NOME_DO_REPO)
git remote add origin https://github.com/SEU_USUARIO/NOME_DO_REPO.git

# Definir branch principal como 'main'
git branch -M main

# Fazer push para o GitHub
git push -u origin main
```

Se pedir credenciais, use:
- **Username**: seu username do GitHub
- **Password**: Personal Access Token (não use sua senha!)
  - Para criar token: https://github.com/settings/tokens
  - Selecione: `repo` (acesso completo aos repositórios)

### Opção B: SSH (Para usuários avançados)

Se já tiver SSH configurado:

```bash
# Adicionar repositório remoto via SSH
git remote add origin git@github.com:SEU_USUARIO/NOME_DO_REPO.git

# Definir branch principal como 'main'
git branch -M main

# Fazer push para o GitHub
git push -u origin main
```

## Passo 5: Verificar Upload

1. Acesse seu repositório no GitHub: `https://github.com/SEU_USUARIO/NOME_DO_REPO`
2. Verifique se todos os arquivos foram enviados
3. ⚠️ **Confirme que o arquivo `.env` NÃO está lá!**

## Próximos Commits

Para enviar alterações futuras:

```bash
# Verificar arquivos modificados
git status

# Adicionar arquivos específicos
git add arquivo1.ts arquivo2.ts

# Ou adicionar todos
git add .

# Fazer commit com mensagem descritiva
git commit -m "feat: adiciona nova funcionalidade X"

# Enviar para o GitHub
git push
```

## Padrões de Mensagens de Commit

Use commits semânticos:

- `feat:` - Nova funcionalidade
- `fix:` - Correção de bug
- `docs:` - Alterações na documentação
- `refactor:` - Refatoração de código
- `test:` - Adição/alteração de testes
- `chore:` - Tarefas de manutenção

**Exemplos**:
```bash
git commit -m "feat: adiciona validação de campos obrigatórios"
git commit -m "fix: corrige erro ao enviar dados vazios"
git commit -m "docs: atualiza README com exemplos de uso"
```

## Criar Branches (Opcional)

Para trabalhar em funcionalidades separadas:

```bash
# Criar e mudar para nova branch
git checkout -b feature/nome-da-funcionalidade

# Fazer alterações e commits normalmente
git add .
git commit -m "feat: implementa funcionalidade X"

# Enviar branch para o GitHub
git push -u origin feature/nome-da-funcionalidade

# Depois, crie um Pull Request no GitHub
```

## Comandos Úteis

```bash
# Ver status dos arquivos
git status

# Ver histórico de commits
git log --oneline

# Ver diferenças não commitadas
git diff

# Desfazer alterações em arquivo
git checkout -- arquivo.ts

# Ver repositórios remotos configurados
git remote -v

# Atualizar do GitHub (pull)
git pull

# Ver branches
git branch -a
```

## Solução de Problemas

### Erro: "remote origin already exists"

```bash
# Remover remote existente
git remote remove origin

# Adicionar novamente
git remote add origin https://github.com/SEU_USUARIO/NOME_DO_REPO.git
```

### Erro: "failed to push some refs"

```bash
# Sincronizar com o remoto primeiro
git pull origin main --rebase

# Depois fazer push
git push -u origin main
```

### Acidentalmente commitou o .env?

```bash
# Remover do Git (mas manter localmente)
git rm --cached .env

# Fazer commit da remoção
git commit -m "chore: remove .env from git"

# Push
git push
```

⚠️ **Importante**: Se enviou credenciais sensíveis, mude-as imediatamente!

## Configurar GitHub Actions (CI/CD)

O projeto já tem configuração de CI/CD em `.github/workflows/`.

Para ativar:
1. Vá em **Settings** → **Actions** → **General**
2. Em "Actions permissions", selecione "Allow all actions"
3. As actions rodarão automaticamente em cada push

## README do Projeto

Considere adicionar um README.md completo no repositório com:
- Descrição do projeto
- Como instalar e configurar
- Como usar a API
- Exemplos de requisições
- Documentação das variáveis de ambiente

Os arquivos `CLAUDE.md`, `GOOGLE_SHEETS_INTEGRATION.md` e outros `.md` já estão no projeto e servirão como documentação!
