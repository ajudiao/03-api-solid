# Testes E2E com PostgreSQL

Os testes E2E exercitam a aplicação através das rotas HTTP e usam PostgreSQL. Neste projeto, cada configuração do ambiente E2E cria um schema temporário para executar as migrations e guardar os dados do teste.

## Schema temporário não é outro banco

Um schema é uma área de nomes dentro de uma base de dados PostgreSQL. O schema temporário evita que os testes leiam ou alterem as tabelas do schema normal, mas usa o mesmo servidor e o mesmo nome de base de dados presentes em `DATABASE_URL`.

Por isso, esta abordagem é útil para isolar tabelas entre execuções sem criar uma base de dados para cada teste. Porém, **não é isolamento de servidor nem de base de dados**. Se `DATABASE_URL` apontar para produção, o teste ainda se liga ao servidor de produção e cria lá um schema temporário. Não execute os testes contra produção.

## Quando usar

Use esta abordagem quando:

- os testes precisam validar o fluxo completo HTTP → aplicação → Prisma → PostgreSQL;
- quer aplicar as migrations reais num ambiente de teste isolado;
- quer evitar que dados de uma execução contaminem outra;
- o PostgreSQL usado é local ou um serviço descartável de desenvolvimento/CI.

Para maior isolamento e segurança, use uma base de dados dedicada a testes, com credenciais próprias e permissões limitadas. O schema temporário complementa essa separação, mas não a substitui.

## Configuração da conexão

O ambiente E2E lê `DATABASE_URL` através de `dotenv/config`. Configure essa variável para uma base de dados descartável, por exemplo:

```env
DATABASE_URL="postgresql://test_user:test_password@localhost:5432/apisolid_test?schema=public"
```

Use os valores reais do seu PostgreSQL local ou de CI, mas não os comite nem partilhe credenciais. O nome `apisolid_test` é um exemplo de base de dados separada para testes; confirme que a base de dados existe e que o utilizador tem permissões para criar e remover schemas.

Também é possível fornecer a URL apenas ao comando no Linux/macOS:

```bash
DATABASE_URL="postgresql://test_user:test_password@localhost:5432/apisolid_test?schema=public" npm run test:e2e
```

Comandos disponíveis:

```bash
npm run test:e2e
npm run test:e2e:watch
```

## O que o ambiente faz

O ambiente personalizado está em [`prisma-test-enviroment.ts`](../prisma/vitest-enviroment-prisma/prisma-test-enviroment.ts). Durante o setup, ele:

1. Gera um nome aleatório, como `test_7f...`.
2. Substitui o parâmetro `schema` de `DATABASE_URL` por esse nome.
3. Executa `prisma migrate deploy` com a URL temporária.
4. Só então importa o cliente Prisma, para que ele seja criado com a configuração de teste.
5. No teardown, remove o schema temporário e termina a conexão Prisma.

O schema é criado por chamada ao setup do ambiente Vitest; não é criado um schema por cada `it()`.

O cliente Prisma, em [`prisma.ts`](../src/lib/prisma.ts), extrai o schema da URL e passa-o explicitamente ao adaptador PostgreSQL:

```ts
const databaseUrl = new URL(env.DATABASE_URL);
const schema = databaseUrl.searchParams.get("schema");
databaseUrl.searchParams.delete("schema");

const adapter = new PrismaPg(
  { connectionString: databaseUrl.toString() },
  schema ? { schema } : undefined,
);
```

Essa configuração é importante porque o adaptador `pg` precisa receber o schema como opção; não basta alterar a URL usada pelas migrations. O cliente é importado depois de definir a URL temporária para evitar que ele fique configurado com o schema anterior.

## Limites e cuidados

- As migrations e operações de teste usam o schema aleatório; ao terminar, esse schema é removido com `DROP SCHEMA ... CASCADE`.
- Não coloque dados necessários depois do teste nesse schema: ele é temporário.
- O PostgreSQL continua sendo o servidor indicado por `DATABASE_URL`; para não tocar numa base de dados de produção, configure uma base de dados de testes separada.
- Se a conexão falhar ao criar/apagar schemas ou executar migrations, verifique a URL, a existência da base de dados e as permissões do utilizador.
- Se uma pesquisa devolver registos inesperados, confirme que o cliente Prisma está a usar o schema temporário e que os testes não estão a apontar para a base de dados de produção.
