import {
  CarFront,
  Wrench,
  CalendarClock,
  Fuel,
  Gauge,
  Wallet,
  Disc3,
  Files,
  Stethoscope,
  SlidersHorizontal,
  Component,
  CalendarDays,
  BriefcaseBusiness,
  KeyRound,
  ChartSpline,
  ChartColumn,
  MapPinned,
  Store,
} from "lucide-react";
export const names = [
  "Ficha técnica",
  "Manutenções",
  "Preventivas",
  "Abastecimentos",
  "Quilometragem",
  "Financeiro",
  "Pneus",
  "Documentos",
  "Problemas",
  "Modificações",
  "Peças",
  "Calendário",
  "Motorista profissional",
  "Propriedade",
  "Avaliações",
  "Relatórios",
  "Diário de bordo",
  "Contatos",
];
export const icons = [
  CarFront,
  Wrench,
  CalendarClock,
  Fuel,
  Gauge,
  Wallet,
  Disc3,
  Files,
  Stethoscope,
  SlidersHorizontal,
  Component,
  CalendarDays,
  BriefcaseBusiness,
  KeyRound,
  ChartSpline,
  ChartColumn,
  MapPinned,
  Store,
];
export const profiles: Record<string, number[]> = {
  Básico: [0, 1, 7, 16],
  Manutenção: [0, 1, 2, 10, 6, 8, 4, 11, 17],
  Completo: names.map((_, i) => i),
  Profissional: [0, 1, 2, 3, 4, 5, 12, 15, 16],
  Personalizado: [],
};
export const options: Record<string, string> = {
  Veículo: "Carro|SUV|Picape|Motocicleta|Caminhonete|Van|Caminhão|Outros",
  Vínculo: "Próprio|Familiar|Terceiro",
  Situação: "Ativo|Arquivado|Vendido",
  Combustível:
    "Gasolina comum|Gasolina aditivada|Gasolina premium|Etanol|Diesel|GNV|Eletricidade|Outros",
  Sistema:
    "Motor|Lubrificação|Arrefecimento|Alimentação de combustível|Injeção eletrônica|Ignição|Transmissão|Câmbio|Embreagem|Diferencial|Freios|Suspensão|Direção|Pneus e rodas|Sistema elétrico|Bateria|Alternador|Motor de partida|Ar-condicionado|Escapamento|Carroceria|Interior|Segurança|Iluminação|Outros",
  Tipo: "Preventiva|Corretiva|Revisão|Inspeção|Instalação",
  Categoria:
    "Combustível|Manutenção|Peças|Pneus|Impostos|Licenciamento|Seguro|Estacionamento|Pedágios|Lavagens|Financiamento|Aluguel|Acessórios|Multas|Outros",
  Natureza: "Operacional|Principal de financiamento|Patrimonial",
  Posição:
    "Dianteiro esquerdo|Dianteiro direito|Traseiro esquerdo|Traseiro direito|Estepe|Retirado",
  Evento: "Rodízio|Calibragem|Alinhamento|Balanceamento|Reparo|Substituição",
  Documento:
    "IPVA|Licenciamento|Seguro|Multa|Propriedade|Contrato|Garantia|Nota fiscal|Comprovante|Vistoria",
  Estado:
    "Em observação|Aguardando diagnóstico|Diagnosticado|Aguardando reparo|Resolvido|Recorrente",
  Origem: "Manual|Viagem|Inspeção|Correção|Substituição do hodômetro",
  Condição: "Original|Paralela|Usada|Recondicionada",
  Uso: "Pessoal|Profissional",
  Status: "Pendente|Em dia|Encerrado",
  Compromisso: "Oficina|Pagamento|Inspeção|Revisão|Garantia",
  Ramo: "Oficina|Mecânico|Autopeças|Eletricista|Pneus|Serviços",
};
options.Habitual = options.Combustível;
// $ centavos, # decimal, @ data, ? booleano, ~ texto longo, ! vínculo
export const specs =
  "Código do motor|Tipo de motor|#Cilindros|Aspiração|Potência|Torque|Injeção|Transmissão|Câmbio|Tração|Óleo (L)|Especificação do óleo|Fluido de transmissão|Fluido de freio|Arrefecimento|#Tanque (L)|Dimensões dos pneus|Pressão|Dimensões|Peso|Carga|Porta-malas|Bateria|Velas|Filtros|Fonte";
export const fields = [
  "Marca|Modelo|#Ano-modelo|Veículo|Versão|Cor|Placa|Chassi|RENAVAM|#Ano de fabricação|Motorização|Cilindrada|#Marchas|Combustível|Habitual|#Km na aquisição|@Aquisição|$Compra|$Estimativa|Vínculo|Proprietário|Situação|" +
    specs,
  "Tipo|Sistema|$Total|Oficina|!Contato|~Problema|~Diagnóstico|~Serviços|~Peças substituídas|~Peças reparadas|Mecânico|$Peças|$Mão de obra|$Outros|Pagamento|@Garantia",
  "@Vencimento|#Km limite|Sistema|#Intervalo em dias|#Intervalo em km|#Avisar dias antes|#Avisar km antes|Fonte|?Suspensa",
  "Combustível|#Quantidade|#Preço unitário|$Total|?Completo|Posto",
  "Origem|Justificativa",
  "$Total|Categoria|Natureza|!Contato|Pagamento|@Vencimento|?Pago",
  "Posição|Marca|Modelo|$Total|Dimensão|Índice de carga|Índice de velocidade|DOT|@Fabricação|#Sulcos (mm)|Pressão recomendada|!Serviço",
  "Documento|@Vencimento|Status|$Total|~Descrição|#Avisar dias antes",
  "Estado|Sistema|OBD-II|~Descrição|Sintomas|Frequência|Condições|Hipóteses|Diagnóstico confirmado|Oficina|Solução|$Total|!Serviço",
  "~Descrição|$Total|Peças instaladas|Responsável|@Garantia|!Serviço",
  "Marca|Código original|Sistema|!Serviço|Fabricante|Código alternativo|Condição|#Quantidade|$Unitário|$Total|@Garantia|Fornecedor|Link|?Retirada",
  "@Vencimento|Compromisso|!Contato|?Concluído|#Avisar dias antes",
  "$Receita|#Horas|#Km trabalhados|#Corridas|Plataforma|$Combustível|$Pedágios|$Aluguel|$Outros|$Meta diária|$Meta semanal|$Meta mensal",
  "$Venda|$Financiamento|Benfeitorias|Proprietário|@Data da venda",
  "$Estimativa|Mês FIPE|Fonte",
  "",
  "Partida|Destino|#Km inicial|Uso|Motivo|$Pedágios|$Outros",
  "Ramo|Telefone|WhatsApp|Endereço|Especialidade|Site|Avaliação",
  "!Pneu|Evento|!Trocar com|#Pressão|#Sulcos (mm)",
].map((x) => x.split("|").filter(Boolean));
export const label = (s: string) => s.replace(/^[$#@?!~]/, "");
export const moduleOf = (m: number) => (m === 18 ? 6 : m);
export const title = (m: number) => (m === 18 ? "Evento de pneu" : names[m]);
