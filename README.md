# MotorOS

Garagem pessoal em português brasileiro, com instalação pela web e dados locais. A versão 1.0 usa HTTPS e arquivos estáticos. Não há cadastro, servidor de dados, anúncios, telemetria da aplicação ou API externa. O provedor que serve os arquivos pode registrar acessos HTTP. A garagem começa vazia. A foto da capa é uma ilustração gerada para o projeto.

## Comece pelo iPhone

1. Publique em HTTPS conforme a seção abaixo. Descompactar um ZIP no iPhone e abrir o HTML em Arquivos não instala uma PWA.
2. Abra o endereço final pelo Safari fora da navegação privada. Use Compartilhar → Adicionar à Tela de Início. Ative “Abrir como App da Web” se aparecer.
3. Abra **pelo ícone** ainda com internet. Em Preferências confira “Cache offline instalado”. Feche e abra novamente em modo avião antes de usar em campo.
4. Em Minha garagem escolha Cadastrar veículo. Um apelido basta. Para acompanhar apenas serviços escolha Básico. Para leitura manual, escolha Completo ou ative Quilometragem.
5. Registre uma manutenção em Adicionar. No histórico toque no registro para consultar, editar ou excluir. Cadastre o combustível habitual nos dados adicionais do veículo, mesmo sem monitorar abastecimentos.
6. Faça um backup e confira o arquivo salvo. Safari, ícone instalado, navegadores e outras origens podem usar bancos distintos. Ao mudar de contexto transfira o JSON.

No Android use Instalar aplicativo no navegador compatível. Em computadores use o site ou o ícone de instalação, quando oferecido. Não é preciso App Store ou assinatura Apple. Use navegadores recentes com IndexedDB, Service Worker, dialog, Web Crypto e crypto.randomUUID.

## Publicação gratuita pelo GitHub Pages

A [documentação oficial](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) consultada na preparação confirma o GitHub Pages em repositórios públicos no GitHub Free. Consulte também os [limites de uso](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Use como projeto pessoal, sem domínio próprio. As condições do provedor podem mudar.

1. Crie uma conta gratuita e um repositório público vazio chamado MotorOS em github.com/new. Não inicialize com README, licença ou .gitignore.
2. Descompacte o pacote de código. Confira se a pasta oculta .github está presente. Em um terminal dentro do diretório com package.json, execute os comandos abaixo. Substitua SEU_USUARIO e autentique pelo GitHub quando solicitado. Para a cópia que já tem Git e commit, execute apenas os dois últimos comandos.

```sh
git init -b main
git add -- .github .gitignore AGENTS.md PLAN.md PROGRESS.md README.md e2e index.html package.json package-lock.json playwright.config.ts public src tsconfig.json vite.config.ts
git commit -m "Publicar MotorOS"
git remote add origin https://github.com/SEU_USUARIO/MotorOS.git
git push -u origin main
```

3. No repositório, em Settings → Pages → Build and deployment → Source escolha GitHub Actions. Em Actions → MotorOS → Run workflow escolha main. A primeira tentativa automática pode ocorrer antes da ativação do Pages. Nesse caso reexecute após configurar.
4. Aguarde o job publish terminar e abra https://SEU_USUARIO.github.io/MotorOS/ com a barra final. Em Settings → Pages mantenha Enforce HTTPS habilitado. A ação instala as dependências bloqueadas, roda os testes Vitest, compila e envia somente dist. Para outro host estático HTTPS, publique o conteúdo do ZIP estático com index.html na raiz do caminho escolhido.
5. Não inclua backups, arquivos pessoais, placas ou fotos no repositório. O código e recursos de instalação serão públicos. Os registros ficam no navegador. A origem do navegador inclui o domínio inteiro, independentemente da pasta. Não hospede aplicações de terceiros não confiáveis no mesmo domínio. Para dados sensíveis prefira uma origem exclusiva e proteja o acesso à conta que publica o código.

## Desenvolvimento

Use Node.js 24 e npm. Execute na raiz do projeto.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
npx playwright install --with-deps chromium webkit
npm run e2e
```

Os testes de interface aceitam CHROME_BIN e WEBKIT_BIN para executáveis já disponíveis. O Playwright inicia uma prévia em 127.0.0.1 na porta 4173 se necessário. Para testar o cache use a compilação de produção. A versão de desenvolvimento usa recarga a quente, sem a política CSP de produção e sem cache de instalação. Não use um servidor HTTP na rede local como substituto de HTTPS no iPhone.

## Personalização e rotinas

- Preferências oferece temas escuro, claro e automático, destaque, nome, perfil padrão, categorias editáveis, modelos e bloqueio. A demonstração só é oferecida com a garagem vazia. Remova o veículo de exemplo antes de cadastrar ou importar veículos reais.
- Em um veículo, Personalizar separa visibilidade, cartão, favorito e alertas. As setas movem módulos e cartões. Aplique perfis, copie outro veículo, salve um modelo e confirme em Salvar painel. Os perfis são Básico, Manutenção, Completo, Profissional e Personalizado. Use Módulos para acessar itens ativos sem cartão.
- Ocultar preserva dados. Gastos e leituras continuam nos cálculos e nas consultas consolidadas. Para interromper avisos desmarque Alertas. A lupa pode incluir módulos ocultos. Arquivados e vendidos aparecem no filtro da garagem e ficam fora da agenda ativa.
- Ficha técnica, manutenção, preventivas, peças, pneus, problemas, documentos, modificações, contatos, abastecimentos, leituras, financeiro, propriedade, avaliações, calendário, diário e turnos usam registros por veículo. Use Mais detalhes para vínculos, notas, tags e campos adicionais. Para trocar dois pneus registre um rodízio. Para quatro, registre as permutas necessárias. Não altere a posição inicial para representar uma troca histórica.
- Use a data de instalação nas peças. Marque Retirada após substituição. Em manutenção, detalhe vários itens nos campos de texto e vincule peças do catálogo para histórico individual. A busca textual considera os campos armazenados. Em serviços use modelos para repetir checklists. A renovação de preventiva é opcional e usa os intervalos informados.
- A agenda reúne datas e limites por km. O ICS leva apenas eventos com data como eventos de dia inteiro. Alertas existem dentro do app. Não há push em segundo plano, diagnóstico automático, GPS, OBD ou consulta à FIPE. Registre referência, mês e fonte manualmente. O painel de sistemas não atesta segurança.
- Em Relatórios selecione o tipo e os campos. Confira títulos e textos livres na prévia, pois podem conter dados pessoais. Em Imprimir escolha Salvar como PDF. No iPhone expanda a prévia de impressão e compartilhe em Arquivos. Anexos não são incorporados ao PDF. O comparador em Mais usa simulações temporárias.

## Cálculos e limites da interpretação

Os dias são definidos em America/Sao_Paulo. Datas persistem em ISO e são mostradas em DD/MM/AAAA. Dinheiro é armazenado como sequência de dígitos em centavos inteiros. Preços unitários de energia e combustível admitem frações de centavo. Produtos usam BigInt e arredondamento ao centavo. Taxas e médias usam números de ponto flutuante na apresentação.

- O consumo é a distância entre leituras de tanque cheio dividida pelas quantidades após a primeira carga até a última completa, incluindo parciais. Ciclos são ponderados pela quantidade e separados por L, m³ ou kWh. Unidades diferentes interrompem o ciclo. Uma quantidade ausente impede fechar aquele trecho. Cadastre todas as cargas. Não há detecção de abastecimentos omitidos.
- Uma leitura menor requer justificativa na leitura que representa o recuo. Períodos com correção não recebem distância consolidada. A distância por mês usa apenas as leituras dentro do mês. Não há interpolação entre meses. O custo por km considera os dias da primeira à última leitura selecionada. Sem distância positiva a taxa fica indisponível.
- O total manual substitui o detalhamento. Peças, pneus, problemas ou acessórios vinculados a um serviço pressupõem custo incluído na visita. Marque Já contabilizado ao repetir comprovantes. Despesas com vencimento aguardam Pago. Documentos Pendentes são excluídos até mudar o status. A data do registro determina o agrupamento. Use natureza explícita para juros operacionais. Financiamento sem classificação fica fora do operacional. A aquisição e as avaliações são patrimoniais. Para refletir saídas de caixa vinculadas a elas use lançamento financeiro patrimonial.
- O resultado profissional usa receita e custos registrados nos turnos, viagens profissionais e despesas marcadas como profissionais. Registre cada gasto uma vez. As taxas usam horas e km dos turnos. As metas usam o período atual dentro do filtro. Não há rateio automático de custos mistos. A venda menos compra é nominal, sem juros, impostos ou custo de utilização. Valores ausentes não comprovam um custo nulo.

## Backup, troca de aparelho e privacidade

Em Mais → Backup e dados exporte JSON versionado completo ou reduzido, de todos os veículos ou de um. O completo geral inclui preferências, modelos e anexos. O individual inclui o painel do veículo. Escolha o destino em Arquivos, inclusive iCloud Drive manualmente. Faça isso regularmente e antes de remover o app. O sistema pode liberar espaço ou apagar dados. Não há sincronização automática.

Para criptografar o arquivo, defina uma senha longa e exclusiva antes de exportar. O envelope usa Web Crypto, PBKDF2-SHA-256 com 600 mil iterações, sal aleatório e AES-GCM de 256 bits com IV aleatório. Guarde a senha separadamente. Sem senha o JSON é legível. O bloqueio local é apenas visual ao abrir ou bloquear manualmente. Não criptografa o IndexedDB e não oferece Face ID. Não guarde credenciais ou conteúdo que exija cofre criptografado.

Na instalação de destino digite a senha, se houver, e selecione o JSON. Confira a prévia. Mesclar mantém o registro local quando o UUID coincide. Não resolve versões divergentes. Substituir tudo remove inclusive veículos ausentes do arquivo. Uma cópia preventiva local fica em Recuperação até a próxima operação destrutiva. Apagar todos exige download preventivo e nova confirmação. O bloqueio do aparelho de destino é preservado ao restaurar.

CSV permite mapear colunas, corrigir linhas e validar antes de confirmar. Use UTF-8, título e data, reais com vírgula, Sim ou Não e os cabeçalhos do arquivo exportado como referência. CSV cria novos registros a cada importação. Use JSON para transportar anexos, IDs, vínculos e modelos.

## Arquitetura e evolução

| Caminho | Responsabilidade |
| --- | --- |
| src/main.tsx | Navegação sem rotas de servidor, garagem, painel, preferências, ciclo da PWA |
| src/Editor.tsx e DateField.tsx | Formulários progressivos, perfis e configuração modular |
| src/Views.tsx | Agenda, histórico, situação, métricas, comparação e impressão |
| src/modules.ts | IDs estáveis, perfis, categorias, ícones e metadados de campos |
| src/model.ts | Tipos e esquemas Zod, datas, relações e consistência |
| src/db.ts | Dexie, transações, restauração e migração de esquema |
| src/calc.ts | Cálculos derivados, recorrência, consumo e posições |
| src/files.ts e Transfer.tsx | Arquivos locais, Web Crypto, ICS, JSON e CSV sob demanda |
| src/style.css e public/ | CSS responsivo, ícones, imagem de capa e avisos de licença |
| src/core.test.ts e e2e/ | Vitest com fake-indexeddb e Playwright |
| vite.config.ts e .github/workflows/ | Base relativa, manifesto, Workbox e publicação |

O cadastro do veículo é a raiz identificada por id igual a car. Eventos são vinculados por car e classificados por m. A tabela rows tem índice composto por veículo e módulo. prefs guarda configurações gerais e undo guarda uma cópia recente. A versão 2 adicionou undo e o índice sem recriar registros. O formato JSON tem sua própria versão. Para atualizar, faça backup, teste, publique na mesma origem e aceite a atualização quando terminar de editar. Uma versão em espera só é ativada após confirmação.

## Limitações conhecidas

- WebKit Linux não reproduz integralmente iOS. Instalação física, VoiceOver, impressão, Arquivos, anexos grandes, políticas de retenção e modo standalone precisam de confirmação em aparelhos reais.
- Os anexos são embutidos no JSON e nas linhas, sem miniaturas pré-computadas. Imagens comuns podem ser reduzidas a JPEG de até 1800 px. Preserve originais de documentos. PDF incorporado depende do navegador. HEIC e alguns codecs podem exigir conversão prévia. A aplicação carrega a coleção na memória e pagina a apresentação. O teste de volume não incluiu milhares de fotos.
- O painel resume módulos. Não há editor livre de gráficos ou arrastar e soltar. A ordem usa setas. Contatos são por veículo. Itens de uma visita são textos e peças vinculadas, sem estoque automático. Mudanças de estado de problemas são edições, sem trilha completa de revisões. Modelos não substituem um sistema de formulários condicionais.
- O relatório local usa a impressão do navegador. Simulações são somas parciais dos valores preenchidos, sem amortização bancária. A visualização mensal da agenda depende de datas e a janela anual usa 365 dias. A busca usa texto literal. Não há conciliação semântica de despesas independentes nem deduplicação de CSV.
- Evite editar o mesmo veículo em duas abas simultâneas. O último salvamento pode prevalecer. Fechar uma edição antes de salvar perde o rascunho.
