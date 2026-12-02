# Política de segurança

## Versões suportadas

Só a versão em `main` recebe correções.

## Como reportar uma vulnerabilidade

**Não abra issue pública.** Use o reporte privado do GitHub:

1. Vá na aba **Security** deste repositório.
2. Clique em **Report a vulnerability**.
3. Descreva o problema, como reproduzir e o impacto.

Você recebe uma resposta em até 7 dias. Depois de corrigido, o crédito é seu no aviso de segurança, se quiser.

## Escopo

- O app não guarda tokens de usuários. O `GITHUB_TOKEN` opcional fica só no ambiente do servidor.
- Toda entrada de login é validada antes de qualquer chamada ao GitHub.
