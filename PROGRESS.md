# Progresso
Ambiente analisado. Plano definido. Em desenvolvimento.

## Dados
Módulos declarativos, validação, índices, vínculos, centavos e cálculos implementados. Backup JSON com anexos e AES-GCM opcional. WebKit necessitou bibliotecas Debian adicionais em /tmp. Próxima etapa: formulários e navegação.

## Interface e verificação parcial
Garagem, edição, painel, agenda, histórico, relatórios para impressão, simulador, arquivos e importação implementados. Primeiro build falhou no caminho da fonte. Corrigido com WOFF2 local. Revisão a 390 px revelou botão quebrando linhas, corrigido e verificado. 13 testes passaram incluindo lote de 4 mil registros. Primeiro teste de interface usou seletor exato incompatível com o subtítulo. Corrigido para o nome acessível do botão. Chromium passou inclusive offline.

## Entrega 1.0

- Garagem, ficha, edição, isolamento por veículo, favoritos, arquivamento, perfis, modelos, ordem, visibilidade, alertas e painel implementados. Tema e preferências locais. Demonstração exclusiva e removível.
- Registros de serviços, peças e problemas relacionados, preventivas, leituras, combustível e eletricidade, pneus e permutas, financeiro, documentos, modificações, contatos, viagens, trabalho, propriedade e avaliação. Agenda e ICS, comparador, busca, impressão local, CSV e JSON com criptografia opcional.
- React e TypeScript estrito, CSS próprio, barras HTML nativas e Lucide. Dexie com eventos por módulo. Metadados declarativos, Zod, backup JSON v1 e banco v2. Sem backend. Service worker por confirmação com cache local. Workflows do Pages prontos. Repositório remoto não configurado.
- Corrigidos caminho da fonte, quebra móvel, datas no idioma do navegador, persistência de seleções personalizadas, gastos fora da janela de km e dependências locais do WebKit. Nenhuma biblioteca de sistema foi incluída no projeto.
- Verificação final de produção com TypeScript e Vite aprovada. Vitest passou 17 testes, inclusive migração, restauração, validação, criptografia, isolamento, leituras, custos, parciais e rodízio. Carga de 40 veículos e 4.000 eventos sintéticos em fake-indexeddb, sem benchmark em dispositivos.
- Playwright passou 10 testes, cinco em Chromium e cinco em WebKit Linux, tela de 390 × 844. Cadastro e edição, manutenção, ocultar e reativar, recarregar offline com dados e abrir backup, exportação e importação em contexto novo, CSV, consulta de atualizações e troca simulada de versões sob /MotorOS/ por confirmação. Revisão visual em 390 × 844 e 1360 × 880. Sem testes em iPhone físico ou Android físico.
- Próximos passos de validação incluem publicação na conta do proprietário, Safari instalado, VoiceOver, impressão, iCloud Drive, grandes anexos e conflitos de abas. Evoluções incluem armazenar binários e miniaturas separadamente, detalhar itens de visita, histórico de mudanças de diagnóstico, rateio de custos mistos, ampliar testes de UI módulo a módulo e aprimorar relatórios. Consulte as limitações no README.
