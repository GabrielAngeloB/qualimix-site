# Formulário de orçamento pelo WhatsApp

A landing page não grava os dados do formulário em banco de dados e não cria leads automaticamente no CRM. O formulário monta uma mensagem e direciona o visitante para o WhatsApp da Qualimix.

## Campos

- Serviço de interesse: obrigatório.
- Descrição da obra: obrigatória.
- Nome: opcional.
- Empresa: opcional.
- Região/local da obra: opcional.

O formulário não solicita sobrenome, telefone ou e-mail. Como o visitante conclui a solicitação dentro do WhatsApp, não é necessário digitar novamente o número usado na conversa.

## Fluxo

1. O visitante escolhe o serviço e descreve o que precisa.
2. O navegador valida os campos e exige a confirmação do aviso de privacidade.
3. O site monta uma mensagem com o serviço e os campos opcionais que foram preenchidos.
4. O navegador abre o WhatsApp da Qualimix com a mensagem pronta.
5. O visitante revisa e envia a mensagem no próprio WhatsApp.

Abrir o WhatsApp não envia a mensagem automaticamente. O visitante precisa confirmar o envio no aplicativo ou na versão web.

## Destino

O número de atendimento é configurado em `src/content/site.ts`, na constante `WHATSAPP_NUMBER`. O link usa o formato `https://wa.me/` com a mensagem codificada em URL.

## Privacidade

O site não persiste os valores do formulário. Ao enviar a mensagem, o visitante compartilha o conteúdo e as informações de perfil disponibilizadas pelo WhatsApp com a Qualimix. O aviso de privacidade exibido no site explica esse fluxo.
