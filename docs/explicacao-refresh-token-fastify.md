# Entendendo a função `refresh()` --- Fastify e JWT

## 1. Qual é a finalidade?

A função `refresh()` serve para renovar a autenticação de um utilizador
sem obrigá-lo a introduzir novamente o email e a senha, desde que o
**Refresh Token** ainda seja válido.

Num sistema de autenticação com JWT, normalmente usamos dois tokens:

-   **Access Token:** é enviado nas requisições para aceder a recursos
    protegidos. Costuma ter uma validade curta.
-   **Refresh Token:** é utilizado para pedir um novo Access Token
    quando o anterior expira. Costuma ter uma validade maior e deve ser
    protegido com cuidado.

A ideia principal é: o Access Token permite aceder à aplicação; o
Refresh Token permite renovar a autorização.

## 2. O código que vamos estudar

``` ts
import type { FastifyReply, FastifyRequest } from "fastify";
import { authenticateSchema } from "@/schemas/authencate.js";
import { InvalidCredentialsError } from "@/use-cases/error/invalid-credentials-erros.js";
import { makeAutenticateUseCase } from "@/use-cases/factories/make-authentica-use-case.js";

export async function refresh(request: FastifyRequest, reply: FastifyReply) {
  await request.jwtVerify({ onlyCookie: true });

  const token = await reply.jwtSign({}, { sign: { sub: request.user.sub } });

  const refreshToken = await reply.jwtSign(
    {},
    { sign: { sub: request.user.sub, expiresIn: "7d" } },
  );

  return reply
    .setCookie("refreshToken", refreshToken, {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: true,
    })
    .status(200)
    .send({
      token,
    });
}
```

**Nota sobre os imports:** no trecho apresentado, `authenticateSchema`,
`InvalidCredentialsError` e `makeAutenticateUseCase` não são utilizados
dentro da função `refresh()`. Se realmente não forem utilizados noutro
ponto do ficheiro, podem ser removidos. Isso não altera o funcionamento
da função.

## 3. Explicação linha por linha

### 3.1. Receber a requisição e a resposta

``` ts
export async function refresh(request: FastifyRequest, reply: FastifyReply)
```

-   `request` representa a requisição que chegou ao servidor.
-   `reply` representa a resposta que o servidor vai enviar.
-   `async` permite utilizar `await` para esperar operações assíncronas.

### 3.2. Verificar o JWT que veio no cookie

``` ts
await request.jwtVerify({ onlyCookie: true });
```

Esta linha pede ao plugin JWT do Fastify para verificar o token recebido
através de um cookie.

A opção `onlyCookie: true` faz com que a verificação procure o token nos
cookies, em vez de aceitar o token do cabeçalho `Authorization`.

O token precisa ser válido: a assinatura deve corresponder à chave
configurada e o token não pode estar expirado. Se a verificação falhar,
normalmente o Fastify interrompe a execução e responde com um erro de
autenticação.

Quando a verificação é bem-sucedida, os dados do JWT ficam disponíveis
em:

``` ts
request.user
```

Por exemplo:

``` ts
request.user.sub
```

A propriedade `sub` significa *subject* e identifica o sujeito a que o
token pertence --- neste caso, o utilizador.

**Atenção:** `onlyCookie: true` não escolhe, por si só, o nome
`refreshToken`. O nome e a estratégia de leitura dependem da
configuração do plugin JWT e do suporte de cookies usado na aplicação.
Confirma se o plugin está configurado para ler o cookie `refreshToken`.

### 3.3. Criar um novo Access Token

``` ts
const token = await reply.jwtSign(
  {},
  {
    sign: {
      sub: request.user.sub
    }
  }
);
```

`reply.jwtSign()` cria e assina um novo JWT.

O primeiro argumento, `{}`, é o payload adicional. Neste exemplo, está
vazio.

No segundo argumento, `sign`, são indicadas as opções de assinatura. A
propriedade `sub` recebe o identificador do utilizador que foi obtido do
token validado.

Assim, o novo token continua associado ao mesmo utilizador.

A validade deste Access Token depende das opções de assinatura ou da
configuração global do plugin JWT. Neste trecho não aparece uma validade
específica para ele.

### 3.4. Criar um novo Refresh Token

``` ts
const refreshToken = await reply.jwtSign(
  {},
  {
    sign: {
      sub: request.user.sub,
      expiresIn: "7d"
    }
  }
);
```

Aqui é criado outro JWT, também associado ao mesmo utilizador.

A diferença importante é:

``` ts
expiresIn: "7d"
```

`7d` significa sete dias. Portanto, este Refresh Token é configurado
para expirar sete dias depois da sua emissão.

O código está a gerar um novo Refresh Token a cada renovação. Este
comportamento é conhecido como **rotação de Refresh Token**, mas uma
rotação segura deve também controlar a reutilização de tokens antigos e
permitir revogar sessões. Apenas emitir um novo token não invalida
automaticamente o anterior.

### 3.5. Guardar o Refresh Token num cookie

``` ts
return reply.setCookie("refreshToken", refreshToken, {
  path: "/",
  httpOnly: true,
  secure: true,
  sameSite: true,
})
```

O servidor envia um cookie chamado `refreshToken` com o novo Refresh
Token.

Significado das opções:

  -----------------------------------------------------------------------
  Opção                               Significado
  ----------------------------------- -----------------------------------
  `path: "/"`                         O cookie pode ser enviado para as
                                      rotas do domínio.

  `httpOnly: true`                    JavaScript executado no navegador
                                      não consegue ler diretamente o
                                      cookie.

  `secure: true`                      O navegador só envia o cookie
                                      através de HTTPS.

  `sameSite: true`                    No Fastify, o valor booleano `true`
                                      corresponde à política `Strict`,
                                      restringindo o envio a contextos do
                                      mesmo site.
  -----------------------------------------------------------------------

O atributo `httpOnly` ajuda a reduzir o risco de roubo do cookie através
de JavaScript injetado na página. Não elimina todos os riscos de
segurança.

Em desenvolvimento local com HTTP, `secure: true` pode impedir que o
navegador envie o cookie. Em produção, a aplicação deve utilizar HTTPS.

Se o frontend e a API estiverem em sites diferentes, será necessário
analisar cuidadosamente `SameSite`, `Secure`, CORS e o envio de
credenciais. Não basta alterar `SameSite` sem avaliar a proteção contra
CSRF.

### 3.6. Enviar a resposta

``` ts
.status(200)
.send({
  token,
});
```

O servidor responde com o estado HTTP `200`, indicando sucesso, e envia
o novo Access Token no corpo da resposta.

O Refresh Token não aparece no JSON: é enviado no cabeçalho
`Set-Cookie`.

## 4. Fluxo completo da renovação

1.  O utilizador faz login com as suas credenciais.
2.  O backend cria um Access Token e um Refresh Token.
3.  O frontend utiliza o Access Token nas requisições protegidas.
4.  O Access Token expira.
5.  O frontend envia uma requisição para a rota de renovação, por
    exemplo, `POST /refresh`.
6.  O navegador envia o cookie `refreshToken`, desde que as
    configurações permitam.
7.  O backend verifica o Refresh Token.
8.  Se for válido, o backend cria um novo Access Token e um novo Refresh
    Token.
9.  O backend envia o novo Refresh Token no cookie e o novo Access Token
    no corpo da resposta.
10. O frontend passa a utilizar o novo Access Token.

Se o Refresh Token também estiver expirado ou for inválido, o utilizador
terá de autenticar-se novamente.

## 5. Access Token vs. Refresh Token

  Característica                  Access Token                   Refresh Token
  ------------------------------- ------------------------------ -----------------------
  Finalidade                      Aceder a recursos protegidos   Renovar tokens
  Validade                        Geralmente curta               Geralmente mais longa
  Utilização                      Em requisições à API           Na rota de renovação
  Neste exemplo                   Devolvido no JSON              Enviado em cookie
  Expiração explícita no trecho   Não                            7 dias

## 6. Exemplo simples

Imagina que a Ana iniciou sessão.

-   O backend emite um Access Token válido por 15 minutos (supondo que
    essa seja a configuração da aplicação).
-   Emite também um Refresh Token válido por 7 dias.
-   Após 15 minutos, o Access Token expira.
-   A Ana continua com o cookie do Refresh Token válido.
-   O frontend chama a rota `/refresh`.
-   O backend valida o cookie e emite novos tokens.
-   A Ana continua a utilizar a aplicação sem introduzir novamente a
    senha.

Os 15 minutos são apenas um exemplo. O código apresentado não define
esse prazo para o Access Token.

## 7. Pontos importantes de segurança

1.  **Validar o Refresh Token:** verificar assinatura, expiração e os
    restantes requisitos de validação.
2.  **Separar os tokens:** idealmente, utilizar segredos ou chaves
    diferentes e identificar claramente o tipo de token. Assim, um
    Access Token não deve ser aceite como Refresh Token.
3.  **Controlar sessões:** considerar guardar o estado das sessões no
    servidor para permitir revogação, logout e deteção de reutilização
    de tokens antigos.
4.  **Implementar rotação corretamente:** quando um Refresh Token é
    utilizado, invalidar o anterior ou garantir que o sistema controla a
    família de tokens e a reutilização.
5.  **Proteger cookies:** usar `HttpOnly`, `Secure` em HTTPS e uma
    política `SameSite` adequada.
6.  **Considerar CSRF:** cookies são enviados automaticamente pelo
    navegador em determinadas condições. A rota de renovação precisa de
    proteção adequada contra pedidos forjados.
7.  **Evitar exposição:** não guardar o Refresh Token em locais
    acessíveis desnecessariamente ao JavaScript do frontend.

## 8. Uma observação sobre o código apresentado

Há três imports que não são utilizados na função mostrada:

``` ts
import { authenticateSchema } from "@/schemas/authencate.js";
import { InvalidCredentialsError } from "@/use-cases/error/invalid-credentials-erros.js";
import { makeAutenticateUseCase } from "@/use-cases/factories/make-authentica-use-case.js";
```

Se não forem usados noutra parte do mesmo ficheiro, podem ser removidos.

Também é importante confirmar a configuração do `@fastify/jwt` e do
plugin de cookies: o `jwtVerify({ onlyCookie: true })` precisa de
conseguir obter o token do cookie correto.

## 9. Testa os teus conhecimentos

**1. Qual é a finalidade principal da função `refresh()`?**

Resposta: renovar os tokens de autenticação quando o Access Token
expira, desde que o Refresh Token seja válido.

**2. Por que o Refresh Token é guardado num cookie `httpOnly`?**

Resposta: para impedir que JavaScript no navegador leia diretamente o
cookie.

**3. O que significa `expiresIn: "7d"`?**

Resposta: o token expira sete dias depois de ser emitido.

**4. O que acontece se o Refresh Token estiver expirado?**

Resposta: a verificação falha e o utilizador precisa de voltar a
autenticar-se.

**5. O Refresh Token é enviado no JSON da resposta?**

Resposta: não. Neste código, é enviado através do cookie `Set-Cookie`. O
JSON contém apenas o Access Token.

------------------------------------------------------------------------

## 10. Resumo final

A função `refresh()` tem uma responsabilidade específica: **renovar a
autenticação de um utilizador sem exigir um novo login, desde que exista
um Refresh Token válido**.

O processo pode ser resumido em três ações:

1.  Verificar o Refresh Token recebido no cookie.
2.  Criar um novo Access Token e um novo Refresh Token.
3.  Enviar o Access Token na resposta e guardar o novo Refresh Token num
    cookie.

Compreender esta função ajuda-te a perceber como funciona a gestão de
sessões e a renovação de JWT numa API construída com Fastify.
