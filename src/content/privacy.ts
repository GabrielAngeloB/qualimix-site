/**
 * Aviso de privacidade exibido junto ao formulário de contato.
 * O texto deve ser revisado pelo responsável jurídico/privacidade da Qualimix
 * antes de uso em produção.
 */
import { PHONE_DISPLAY } from './site'

export const PRIVACY_SECTIONS = [
  {
    title: 'Quais dados são incluídos na mensagem',
    body: 'Serviço de interesse e descrição da obra. Nome, empresa e região/local da obra são opcionais. O formulário não solicita telefone nem e-mail.',
  },
  {
    title: 'Como funciona o envio',
    body: 'O formulário valida os campos no navegador e abre uma conversa com a Qualimix no WhatsApp, com o texto já preenchido. O site não grava o formulário em banco de dados nem cria cadastro ou protocolo. Você pode revisar, editar ou apagar o texto antes de tocar em Enviar no WhatsApp.',
  },
  {
    title: 'Compartilhamento',
    body: 'Quando você toca em Enviar, o conteúdo da mensagem e as informações de perfil disponibilizadas pelo WhatsApp são compartilhados com a Qualimix. O tratamento de dados realizado pelo WhatsApp/Meta também está sujeito às políticas e configurações desse serviço.',
  },
  {
    title: 'Seus direitos',
    body: `Depois de enviar a mensagem, você pode solicitar acesso, correção ou exclusão das informações compartilhadas falando com a Qualimix pelo WhatsApp ${PHONE_DISPLAY}.`,
  },
] as const
