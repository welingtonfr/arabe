import { DomainError } from "../../shared/index.js";

const MESSAGES: Record<string, string> = {
  INSUFFICIENT_FUNDS: "Você não tem Floquinhos suficientes.",
  ITEM_NOT_FOUND: "Esse item não existe na loja.",
  ITEM_UNAVAILABLE: "Esse item ainda não está disponível.",
  PROPOSER_LACKS_DUPLICATE: "Quem propõe precisa ter essa carta repetida.",
  TARGET_LACKS_DUPLICATE: "A outra pessoa não tem essa carta repetida.",
  TRADE_WITH_SELF: "Você não pode trocar cartas consigo mesmo.",
  TRADE_SAME_CARD: "Escolha cartas diferentes para a troca.",
  TRADE_NOT_FOUND: "Essa troca não existe mais.",
  TRADE_NOT_PENDING: "Essa troca já foi finalizada.",
  TRADE_EXPIRED: "Essa troca expirou.",
  NOT_TRADE_TARGET: "Só quem recebeu a proposta pode aceitar.",
  NOT_TRADE_PARTICIPANT: "Você não participa dessa troca.",
  ALBUM_NOT_FOUND: "Álbum não encontrado.",
  PAGE_NOT_FOUND: "Essa página não existe.",
  SIGN_OWN_ALBUM: "Você não pode assinar o seu próprio álbum.",
  ALREADY_SIGNED: "Você já assinou esse álbum.",
  ALBUM_NOT_COMPLETE: "Esse álbum ainda não está completo. As assinaturas só abrem depois que o dono tiver todas as cartas.",
  SIGNATURE_PENDING: "Você já tem um pedido de assinatura esperando resposta nesse álbum.",
  SIGNATURE_AREA_FULL: "Essa área da página de assinaturas está cheia.",
  SIGNATURE_NOT_FOUND: "Essa assinatura não existe.",
  SIGNATURE_NOT_PENDING: "Esse pedido de assinatura já foi respondido.",
  NOT_ALBUM_OWNER: "Só o dono do álbum pode fazer isso.",
  RUBRIC_MISSING: "Sua rubrica ainda não foi cadastrada. Peça para colocarem o PNG dela em assets/assinaturas.",
  INVALID_AMOUNT: "Quantidade inválida.",
};

export function errorMessage(error: unknown): string {
  if (error instanceof DomainError) return MESSAGES[error.code] ?? `Não foi possível concluir (${error.code}).`;
  console.error(error);
  return "Algo deu errado. Tente novamente em instantes.";
}
