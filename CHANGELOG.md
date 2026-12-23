# Planejador de Estudos — histórico de versões

## V10.47 — 23/12/2026
- Dados ainda menores: o edital e o progresso passam a ser gravados no formato compacto (o progresso não repete disciplina, tópico, prioridade e peso iguais aos do edital, e o edital deixa de guardar uma cópia antiga do progresso). Na nuvem, de cerca de 300 KB para cerca de 190 KB; o espaço usado no aparelho também cai.
- Nada muda nas telas: o app remonta tudo ao ler. O backup exportado continua no formato completo.
- Publicada depois que todos os aparelhos (Windows e Android) registraram a V10.46, que já sabe ler o formato compacto.

## V10.46 — 20/12/2026
- Preparação para dados ainda menores: o app passa a entender um formato compacto do edital e do progresso (sem repetir disciplina, tópico, prioridade e peso nos dois). Esta versão só LÊ esse formato e continua gravando como antes; a gravação compacta entra na V10.47, depois que todos os aparelhos estiverem nesta versão.
- Cada aparelho registra na nuvem a versão do app que usa (código aleatório e tipo de aparelho, sem dados pessoais), para conferir quando todos já foram atualizados.
- O backup exportado continua sempre no formato completo.
- Restaurar uma versão ficou mais seguro: a marca de restauração passa a ser gravada pelo banco no mesmo passo da restauração (antes havia um intervalo de cerca de 1 segundo em que outro aparelho podia somar os dados dele à versão restaurada).

## V10.45 — 20/12/2026
- Dados na nuvem com metade do tamanho: o concurso ativo deixou de ser gravado duas vezes (ia no nível principal e na cópia por concurso). Cada lançamento envia e recebe cerca de metade dos dados de antes.
- Compatível com aparelhos ainda na versão anterior: eles continuam funcionando; a cópia repetida some na próxima gravação de um aparelho atualizado.
- A lista de versões guardadas conta os tópicos e sessões a partir da cópia do concurso ativo (ajuste no banco).

## V10.44 — 20/12/2026
- Com o app aberto, os lançamentos feitos em outro aparelho passam a aparecer sozinhos (a cada 30 s ou ao voltar para o app). Antes só o horário "Nuvem · agora" era atualizado. A atualização espera se você estiver digitando ou com uma janela aberta.
- Se o navegador ficar sem espaço, o app avisa (antes o salvamento falhava sem aviso) e continua enviando à nuvem.
- Removido código de login duplicado que nunca era usado (o de Configurações já usava o da tela de login).
- Documento de arquitetura atualizado (dados, sincronização e restauração).

## V10.43 — 20/12/2026
- Configurações > Backup e arquivos: novo botão "Versões guardadas na nuvem". Mostra as cópias automáticas (a cada 6 h e antes de reduções grandes) com a contagem de tópicos e sessões do concurso ativo, e permite restaurar uma delas.
- A versão restaurada leva uma marca de restauração: os outros aparelhos trocam seus dados por ela em vez de somar, para que a versão antiga não seja completada de novo.
- Restaurar guarda antes a versão atual, então dá para desfazer.
- Tema escuro: os cartões (Configurações, Datas importantes, painel do edital, Personalização) ficavam brancos com texto claro. Agora têm fundo escuro.
- Contraste AA em todas as abas, nos temas claro e escuro (textos cinza, rótulos do cadastro do edital, notas das Estatísticas, botão "Criar conta", indicador da nuvem).

## V10.42 — 20/12/2026
- Senha nova com no mínimo 8 caracteres (cadastro e troca de senha). Quem já tem senha de 6 continua entrando normalmente.

## V10.41 — 19/12/2026
- Abertura mais leve: as bibliotecas de PDF e de planilhas (~350 KB comprimidos) são baixadas só na primeira importação.
- Tela de entrada legível no tema escuro: rótulos, campos e os botões "Criar conta" e "Esqueci a senha" tinham contraste de 1,4 a 1,9:1.

## V10.40 — 17/12/2026
- "Sair" desconecta só este navegador (scope local). Antes, sair derrubava a sessão em todos os aparelhos.
- Trocar a senha continua desconectando todos os aparelhos, por segurança.
- O uso da IA passa a ser registrado pela função no servidor (tabela ai_eventos).

Reúne os antigos arquivos LEIA-ME (mais recente primeiro). Novas versões: acrescentar no topo.

## V10.39 — base comum (15/12/2026)
- Menu lateral marinho da família de apps (westterj.github.io/core), item ativo marcado em dourado, cores e fonte comuns.
- Tailwind sem CDN: as classes usadas estão em css/tw.css, gerado uma vez (abre mais rápido e funciona offline).
- Tema escuro: selos de contagem ("Recentes", "0 registros") deixaram de aparecer brancos.
- Login sem o texto técnico sobre configuração do Google no Supabase.
- Nenhuma regra de dados, sincronização ou IA mudou.

## LEIA-ME-V10.38-COMPLETO

```text
PLANEJADOR DE ESTUDOS V10.38 — PACOTE COMPLETO (V10.32 + V10.33 até V10.38)

Este zip contém o app inteiro já com todas as evoluções. Para publicar, substitua tudo no GitHub por estes arquivos (mantenha as pastas).

O que está incluído
- V10.33  Módulo de usuários: só o administrador usa IA; aba Usuários para liberar/bloquear por pessoa.
- V10.34  Nota por registro; "+ Lançar estudo desta disciplina" pré-preenchido; minutos sem -5/+5; uso da IA (consultas e tokens por modelo).
- V10.35  Edições não voltam mais ao valor antigo após sincronizar com a nuvem.
- V10.36  Botão de IA oculto também pelo HTML/JS (não depende do CSS em cache).
- V10.37  Ícone do app na aba do navegador.
- V10.38  Hora do estudo: sequência por data + hora em Últimos estudos, histórico, sugestões e revisões.

SQL no Supabase (rode uma vez cada, nesta ordem, se ainda não rodou)
1. schema_usuarios_v10_33.sql
2. schema_ia_uso_v10_34.sql
Sem o 1, ninguém vê a IA nem a aba Usuários (falha fechada).

Pendente (opcional, recomendado)
Na Edge Function dynamic-service, barrar quem não tem permissão com study_can_use_ai() (trecho no LEIA-ME-V10.33.txt) e, se quiser contagem à prova de adulteração, gravar o uso (study_ai_usage) lá dentro.

Depois de publicar: Ctrl+Shift+R e confira "V10.38" no título. No celular, feche e reabra o app instalado.
Detalhes por versão: LEIA-ME-V10.33.txt até LEIA-ME-V10.38.txt e ARQUITETURA.md.
```

## LEIA-ME-V10.38

```text
PLANEJADOR DE ESTUDOS V10.38 — HORA DO ESTUDO

O que mudou
- O formulário do Registro agora tem "Data e hora do estudo". A hora já vem preenchida com o horário atual e pode ser ajustada (útil para lançar um estudo feito antes).
- A hora também aparece e pode ser editada no histórico (tabela, cartões, editor inline e modal de edição).
- "Últimos estudos" mostra data e hora e passa a ordenar por data + hora.
- As sugestões usam o mesmo critério: ao comparar quais disciplinas foram estudadas há mais tempo (inclusive no mesmo dia), consideram data + hora. Os cartões de sugestão e a "Próxima recomendação" mostram a hora do último estudo.
- Revisões: uma revisão só conta como posterior ao estudo se for depois dele em data + hora.

Registros antigos
- Não têm hora informada: mostram só a data e não ganham hora inventada.
- Para ordenar, usam a hora em que foram gravados, mas só quando a gravação foi no mesmo dia do estudo. Se não há hora conhecida, ficam antes dos registros com hora naquele dia.
- Para completar um registro antigo, abra o histórico e preencha a hora dele.

Não precisa rodar SQL.
Publicar: index.html, css/estilos.css, js/00-config.js, js/02-sugestoes.js, js/04-inicio.js, js/05-registro.js, service-worker.js, ARQUITETURA.md, LEIA-ME-V10.38.txt. Ctrl+Shift+R e confira "V10.38".

Como testar
1. Registre dois estudos no mesmo dia em disciplinas diferentes, com horas diferentes (ex.: 08:00 e 19:30). "Últimos estudos" mostra o das 19:30 primeiro, com a hora.
2. Nas sugestões (modo Prioridade + data), a disciplina estudada às 08:00 vem antes da estudada às 19:30.
3. Mude a hora de um registro no histórico: a ordem se ajusta.
```

## LEIA-ME-V10.37

```text
PLANEJADOR DE ESTUDOS V10.37 — ÍCONE NA ABA DO NAVEGADOR

A aba mostrava um globo porque o index.html tinha um favicon vazio. Agora usa o ícone do app (livro aberto, azul), o mesmo do app instalado: icons/icon.svg, com icons/icon-192.png de reserva.

Não precisa rodar SQL.
Publicar: index.html, js/00-config.js, service-worker.js, ARQUITETURA.md, LEIA-ME-V10.37.txt (os ícones já existem na pasta icons/).
Se a aba continuar com o globo depois de publicar, é cache de favicon do navegador: Ctrl+Shift+R, ou feche a aba e abra de novo (em último caso, limpe os dados do site).
```

## LEIA-ME-V10.36

```text
PLANEJADOR DE ESTUDOS V10.36 — BOTÃO DE IA OCULTO PARA QUEM NÃO TEM PERMISSÃO

Relato: um usuário viu o botão "Análise assistida do edital com IA" (visível, mas sem funcionar).
Só existe um botão de IA no app e ele já era ocultado por uma regra do arquivo css/estilos.css. Se o navegador do usuário estava com um estilos.css antigo (cache) junto com o index.html novo, a regra não valia e o botão aparecia; ao clicar, a trava do JavaScript respondia "IA não liberada".

O que mudou
- A regra de ocultação agora está dentro do próprio index.html e também é aplicada por JavaScript, desde a abertura do app. Não depende mais do estilos.css.
- Sem permissão confirmada pelo banco, a IA e a aba Usuários ficam ocultas (inclusive durante o carregamento).

Não precisa rodar SQL.

Como publicar
Suba: index.html, js/00-config.js, js/12b-usuarios.js, service-worker.js, ARQUITETURA.md, LEIA-ME-V10.36.txt. Ctrl+Shift+R e confira "V10.36". Peça ao outro usuário para recarregar com Ctrl+Shift+R (no celular, fechar e reabrir o app instalado).

Como conferir a permissão dele (aba Usuários, como administrador)
- Linha dele com "IA bloqueada" e "Sem IA": ele só viu o botão por versão/cache antigo (corrigido nesta versão).
- Linha dele com "IA liberada": o botão apareceu de propósito; se não funcionou, veja em Usuários > Uso da IA > Últimas consultas a linha "Falhou" com a mensagem de erro dele.
Para conferir direto no Supabase (SQL Editor):
  select u.email, coalesce(a.allowed,false) as ia_liberada,
         exists(select 1 from public.study_app_admins s where s.user_id=u.id) as admin
  from auth.users u left join public.study_ai_access a on a.user_id=u.id order by 1;

Lembrete
Esconder o botão não impede quem chamar a Edge Function diretamente. Para barrar de verdade, aplique na dynamic-service a checagem study_can_use_ai() (trecho no LEIA-ME-V10.33.txt).
```

## LEIA-ME-V10.35

```text
PLANEJADOR DE ESTUDOS V10.35 — EDIÇÕES NÃO VOLTAM MAIS AO VALOR ANTIGO

Problema corrigido
Ao editar um dado (por exemplo, diminuir os minutos de um registro no histórico), o ícone do topo ficava "Local · agora", depois voltava para "Nuvem · agora" e o valor editado desaparecia. A sincronização juntava seus dados com a cópia da nuvem mantendo o MAIOR valor (minutos, horas, questões, revisões), o "concluído" marcado e o valor não vazio. Como a nuvem ainda tinha o valor antigo, ele vencia e voltava para a tela.

Como ficou
- Cada registro passa a ter data/hora da última edição. Na sincronização vale o registro editado por último, inclusive para diminuir valores, apagar campos e desmarcar "concluído".
- Sessões lançadas em aparelhos diferentes continuam se somando (registros diferentes não se sobrepõem).
- Registros antigos, sem data de edição, seguem a regra anterior até serem editados uma vez.
- O ícone "Local" ainda aparece por instantes depois de cada alteração (é o aviso de que ela ainda não foi enviada). Isso é normal; agora o valor permanece.

Não precisa rodar SQL.

Como publicar
Suba: index.html, js/00-config.js, js/07-concursos.js, js/09-sincronizacao.js, js/13-iniciar.js, js/auth.js, service-worker.js, ARQUITETURA.md, LEIA-ME-V10.35.txt. Ctrl+Shift+R e confira "V10.35".

Como testar
1. Registro > tabela do histórico: mude os minutos de um registro de 50 para 40. Espere o ícone ir de "Local" para "Nuvem" (cerca de 2 s): deve continuar 40. Recarregue a página: continua 40.
2. Apague o texto de uma nota, ou desmarque "Concluído" de um tópico: o mesmo vale.
3. Com dois aparelhos: edite no celular, abra no computador (ou recarregue): o computador mostra a edição.

Limite conhecido
O total de horas/questões por tópico (Cronograma) é calculado a partir das sessões; se dois aparelhos lançarem sessões diferentes no mesmo tópico ao mesmo tempo, vale o total do aparelho que salvou por último (as sessões em si não se perdem).
```

## LEIA-ME-V10.34

```text
PLANEJADOR DE ESTUDOS V10.34 — NOTA POR REGISTRO, LANÇAMENTO PRÉ-PREENCHIDO E USO DA IA

Novidades
1) "+ Lançar estudo desta disciplina" (e "Usar disciplina") agora abre o Registro já preenchido com o último estudo da disciplina: tópico, minutos, tipo, trilha e a nota. Data = hoje, questões = 0. O histórico já fica filtrado pela disciplina.
2) Campo de minutos simplificado (sem −5/+5); continua aceitando 85 ou 1:25.
3) "Observações" virou "Nota". Cada registro tem a sua nota (vinculada à data, disciplina e tópico). Alterar a nota de um registro no histórico não muda os outros.
4) Cronograma e Prioridades / Últimos estudos: mostram sempre a nota da última sessão; ao editar ali, só a última sessão é alterada.
   - As notas antigas (que eram do tópico e apareciam em todos os registros) passam, uma única vez, para a sessão mais recente de cada tópico. As sessões anteriores ficam sem nota.
5) Aba Usuários: nova seção "Uso da IA" com consultas, tokens aproximados (entrada/saída/total) por modelo, por usuário e as últimas consultas. Filtro: todo o histórico, 30 ou 7 dias.

ORDEM PARA PUBLICAR
1. Supabase > SQL Editor: rode schema_ia_uso_v10_34.sql (uma vez; exige o schema_usuarios_v10_33.sql já aplicado).
2. Suba para o GitHub: index.html, css/estilos.css, js/00-config.js, js/02-sugestoes.js, js/04-inicio.js, js/05-registro.js, js/08-importacao-ia.js, js/09-sincronizacao.js, js/11-datas-anotacoes.js, js/12a-ux.js, js/12b-usuarios.js, service-worker.js, ARQUITETURA.md, LEIA-ME-V10.34.txt, schema_ia_uso_v10_34.sql.
3. Ctrl+Shift+R e confira "V10.34".
Antes de rodar o SQL o app funciona normalmente; só a seção "Uso da IA" avisa que falta rodar.

SOBRE OS TOKENS
- O histórico começa a ser gravado a partir desta versão (consultas anteriores não existem em nenhum lugar).
- O app grava os tokens e o modelo que a resposta da Edge Function informa (usageMetadata e modelVersion do Gemini). Se a função não repassar esses campos, o app estima (caracteres ÷ 4) e marca com "*"; o modelo aparece como "não informado".
- O registro é feito pelo navegador. Para uma contagem à prova de adulteração, grave também dentro da Edge Function (insert em study_ai_usage com o usuário do token).

Como testar
1. Registro: clique em "+ Lançar estudo desta disciplina": tópico, minutos e nota vêm preenchidos e o histórico filtrado.
2. Histórico: mude a nota de um registro; os outros da mesma disciplina/tópico não mudam.
3. Cronograma: edite a nota de um tópico; só a sessão mais recente dele muda.
4. Faça uma Análise de edital com IA; em Usuários > Uso da IA aparece 1 consulta, com o modelo e os tokens.
```

## LEIA-ME-V10.33

```text
PLANEJADOR DE ESTUDOS V10.33 — MÓDULO DE USUÁRIOS (PERMISSÃO DE IA)

O que mudou
- Nova aba "Usuários", visível só para o administrador. Lista todos os usuários cadastrados e, para cada um, escolha "Sem IA" ou "IA liberada".
- Por padrão só o administrador (westter@gmail.com) usa IA. Quem não tem permissão não vê o painel "Análise assistida do edital com IA" (todas as funções de IA do app ficam ocultas).
- Se a consulta de permissão falhar, a IA fica oculta (falha fechada).
- Barra inferior do celular: "Usuários" aparece em "Mais" só para o administrador.

ORDEM PARA PUBLICAR (importante)
1. Supabase > SQL Editor: rode schema_usuarios_v10_33.sql (uma vez). Confira com a consulta comentada no fim do arquivo que westter@gmail.com aparece como administrador.
2. Suba para o GitHub: index.html, css/estilos.css, js/00-config.js, js/01-base.js, js/08-importacao-ia.js, js/12a-ux.js, js/12b-usuarios.js (novo), js/auth.js, service-worker.js, ARQUITETURA.md, LEIA-ME-V10.33.txt, schema_usuarios_v10_33.sql.
3. Abra o app, Ctrl+Shift+R e confira "V10.33".
Se publicar antes de rodar o SQL, ninguém (nem o admin) verá a IA nem a aba Usuários.

BARREIRA NO SERVIDOR (recomendado)
Esconder o botão não impede quem chamar a função diretamente. Para barrar de verdade, na Edge Function dynamic-service, logo depois de validar o usuário e antes de chamar a IA, consulte a permissão com o token do próprio usuário:

  const { data: liberado } = await supabaseDoUsuario.rpc('study_can_use_ai');
  if (!liberado) {
    return new Response(JSON.stringify({ error: 'IA não liberada para este usuário.' }),
      { status: 403, headers: { ...cors, 'Content-Type': 'application/json' } });
  }

(supabaseDoUsuario = cliente criado com o cabeçalho Authorization recebido.) Atenção: se o Planner Escolar usa a mesma função, aplique o bloqueio só às chamadas do Planejador de Estudos (o app envia modo: 'edital'), senão o Planner também seria barrado.

Como testar
1. Entre como administrador: aparece "Usuários" no menu e o painel de IA no Edital.
2. Em Usuários, mude uma conta de teste para "IA liberada"; entre com ela: o painel de IA aparece. Volte para "Sem IA": após reabrir o Edital (ou em até 30 s ao voltar ao app) o painel some.
3. Conta nova: entra como "Sem IA", sem painel de IA e sem aba Usuários.
```

## LEIA-ME-V10.32

```text
PLANEJADOR DE ESTUDOS V10.32 — ESPAÇO INFERIOR, FILTROS E OBSERVAÇÕES

Correções
- O fim de todas as páginas agora fica acima da barra inferior no celular.
- Edital e Registro não rolam mais para o lado: os filtros com nomes longos de disciplina cabem na tela.
- Datas Importantes: a data final ("até") só aparece quando existe; para criar, use "+ período".
- O selo da nuvem só fica âmbar quando há alteração local pendente.

Novidades
- Registrar sessão: campo Observações (opcional). Aparece nos cartões do histórico, na tabela (campo editável), no modal de edição e na busca.
- Histórico: botão "Disciplina do lançamento" filtra pela disciplina escolhida no formulário.
- Tabela do histórico (desktop): botão Editar (lápis).

Como testar
1. Role cada aba até o fim no celular: o último conteúdo deve ficar acima da barra.
2. Edital e Registro: sem rolagem lateral.
3. Registrar uma sessão com observação; ver o cartão; buscar pelo texto da observação.
4. Escolher uma disciplina no formulário e tocar em "Disciplina do lançamento".
```

## LEIA-ME-V10.31

```text
PLANEJADOR DE ESTUDOS V10.31 — CORREÇÃO DO CRONOGRAMA

Problema (V10.30)
- O Cronograma aparecia em todas as abas, o Cronograma mostrava só 3 cartões e a página rolava para a direita.
- Causa: uma regra de CSS do Cronograma no celular vencia a que esconde as abas e mudava a ordem estabelecida.

Correção
- Removida a reordenação do Cronograma no celular. Voltam os 4 cartões (Últimos estudos, Sugestões, Últimas revisões, Revisões sugeridas) na ordem de sempre, no celular e no desktop.
- Mantidos: barra inferior com Lançar e Mais, menu com Fechar, cartão da semana em Estatísticas, datas mescladas por id, selo semanal nas disciplinas, botão Lançar nas sugestões.
- Ícone do aviso "há N dias" trocado por um que existe no Font Awesome gratuito.

Como testar
1. Abra cada aba (Cronograma, Registro, Edital, Estatísticas, Datas, Personalização, Configurações): só a aba escolhida deve aparecer.
2. No Cronograma do celular, confira os 4 cartões e role a página: não deve haver rolagem para o lado.
```

## LEIA-ME-V10.30

```text
PLANEJADOR DE ESTUDOS V10.30 — NAVEGAÇÃO, SEMANA E DATAS

Correções
- A barra inferior não cobre mais o fim das páginas (o espaço agora é reservado no conteúdo principal).
- O botão flutuante "+" foi removido no celular; "＋ Lançar" fica no centro da barra.
- Menu lateral com botão Fechar (X); Esc e toque fora também fecham.
- Datas Importantes: lista única por data, com as concluídas visíveis (riscadas).
- Sincronização: as datas importantes agora são mescladas por id (um aparelho não apaga as datas do outro).

Novidades
- Barra inferior: Cronograma, Edital, ＋ Lançar, Estatísticas, Mais (Datas, Personalização, Configurações, tema).
- Estatísticas: toque numa barra do gráfico semanal para ver o cartão da semana (horas por disciplina) e abrir os registros daquela semana. A tabela de detalhamento foi removida.
- Cronograma: selo "+1h20 na semana" nas disciplinas; sugestões primeiro no celular, com botão para lançar; KPIs em faixa.
- Cabeçalho compacto no celular; selo da nuvem mostra "há 2 dias" (âmbar após 24h).

Como testar
1. Estatísticas > toque numa barra do gráfico de sessões > veja o cartão da semana > "Ver registros desta semana".
2. Datas Importantes: confira se as 4 datas aparecem; marque/desmarque uma e sincronize nos dois aparelhos.
3. Role até o fim de cada tela no celular: o último conteúdo deve ficar acima da barra.
```

## LEIA-ME-V10.29

```text
PLANEJADOR DE ESTUDOS V10.29 — INTERFACE E HISTÓRICO

Registro de Estudos
- Histórico com busca (disciplina, tópico, trilha, tipo, data e texto da anotação do tópico) e filtro de período.
- No celular, cada registro aparece como cartão (data, tempo, disciplina, tópico, anotação, ações). Toque na anotação para ler tudo.
- Estados vazios com ação (Limpar filtros / Lançar o primeiro estudo).
- Desfazer após excluir um registro.
- Minutos livres: aceita 85, 1:25 ou 1h25; botões −5 e +5.

Interface
- Barra inferior no celular (Cronograma, Registro, Edital, Estatísticas, Mais).
- Foco visível em todos os controles, movimento reduzido respeitado, campos de 44px e fonte de 16px no celular, fontes mínimas de 11px.
- Todos os botões com type="button"; campos com rótulo associado.

Como testar
1. No celular: Registro de Estudos > histórico (cartões) > buscar uma aula pelo texto da anotação > filtrar por período.
2. Lançar um estudo digitando 1:25 e outro usando −5/+5.
3. Excluir um registro e tocar em Desfazer.
```

## LEIA-ME-V10.28

```text
PLANEJADOR DE ESTUDOS V10.28 — PRIORIDADE GRAVADA NA SESSÃO

Problema corrigido
- O gráfico "Estudos por prioridade — geral" podia mostrar valores diferentes no desktop e no celular
  (ex.: Alta 15 + Sem prioridade 3 no desktop; Alta 18 no celular), porque a prioridade era deduzida
  do edital carregado em cada aparelho.

O que mudou
- Novas sessões e sessões editadas guardam a prioridade do tópico (campo priority).
- Sessões antigas sem prioridade são preenchidas automaticamente quando o aparelho tem o tópico no edital;
  o app salva e sincroniza essa correção.
- Se o tópico não estiver no edital, a prioridade gravada na sessão é usada.
- A edição de sessão (modal, tabela do histórico e edição inline) também atualiza a prioridade.
- Corrigida a mensagem de erro de sincronização que exibia \n literal.
- Removido o aviso "Deslize horizontalmente" do gráfico de prioridade.

Como testar
1. Abra o app no CELULAR (que tem o edital completo), vá em Estatísticas e aguarde a sincronização.
2. No DESKTOP, sincronize manualmente e recarregue com Ctrl+Shift+R.
3. O gráfico deve mostrar os mesmos valores nos dois aparelhos.
```

## LEIA-ME-V10.27

```text
PLANEJADOR DE ESTUDOS V10.27 — PRIORIDADE DO SNAPSHOT REMOTO

O que mudou nesta versão
- Corrige a sincronização inicial quando a linha da Supabase é mais recente, mas o snapshot local possui timestamp interno conflitante.
- O snapshot remoto passa a prevalecer nesse caso.
- A sincronização manual continua usando a mesclagem segura normal.

Validação
- Versão e cache do PWA atualizados para V10.27.
```

## LEIA-ME-V10.26

```text
PLANEJADOR DE ESTUDOS V10.26 — SINCRONIZAÇÃO INICIAL AUTOMÁTICA

O que mudou nesta versão
- A abertura do aplicativo compara a data de atualização local com a data confirmada na Supabase.
- Quando a nuvem está mais recente, os dados são baixados automaticamente.
- Quando o dispositivo está mais recente, as alterações são enviadas e mescladas.
- A sincronização manual continua disponível para decisões explícitas do usuário.

Validação
- Versão e cache do PWA atualizados para V10.26.
```

## LEIA-ME-V10.25

```text
PLANEJADOR DE ESTUDOS V10.25 — RÓTULOS RESPONSIVOS NAS PRIORIDADES

O que mudou nesta versão
- Permite quebra de linha nos rótulos do gráfico de prioridades.
- Ajusta o espaçamento entre barras.
- Faz o gráfico ocupar a largura disponível no celular para manter todas as categorias visíveis.

Validação
- Versão e cache do PWA atualizados para V10.25.
```

## LEIA-ME-V10.24

```text
PLANEJADOR DE ESTUDOS V10.24 — AJUSTES DOS GRÁFICOS

O que mudou nesta versão
- Compacta o gráfico de estudos por prioridade geral.
- Corrige a renderização das barras no comparativo semanal.
- Mantém os valores do comparativo acima das respectivas barras.

Validação
- Referências dos módulos JavaScript revisadas.
- Cache do PWA atualizado para V10.24.
```

## LEIA-ME-V10.23

```text
PLANEJADOR DE ESTUDOS V10.23 — PADRONIZAÇÃO DOS MÓDULOS JAVASCRIPT

O que mudou nesta versão
- Renomeia estatisticas.js para 12-estatisticas.js, seguindo o padrão numérico dos módulos.
- Renomeia 12-iniciar.js para 13-iniciar.js, preservando a inicialização como último módulo de lógica.
- Atualiza a ordem de carregamento no index.html e a lista de arquivos do service worker.
- Mantém as melhorias de visualização e rolagem dos gráficos de Estatísticas.

Publicação
1. Preserve o supabase-config.js já existente no ambiente de publicação.
2. Publique os arquivos alterados mantendo a estrutura da pasta js.
3. Após publicar, abra Estatísticas e confirme o carregamento dos gráficos e da tabela.
```

## LEIA-ME-V10.22

```text
PLANEJADOR DE ESTUDOS V10.22 — GRÁFICOS GERAIS DE ESTATÍSTICAS

O que mudou nesta versão
- Adiciona gráficos de evolução semanal de estudos e horas.
- Adiciona distribuição de horas por disciplina e estudos por prioridade na semana selecionada.
- Adiciona comparativo semanal de estudos e revisões e gráfico de questões respondidas.
- Os gráficos usam os registros reais de studySessions e são atualizados quando a semana selecionada muda.
- Não requer bibliotecas externas; funciona com o shell offline do PWA.

Publicação
1. Extraia o ZIP na pasta do repositório mantendo a estrutura.
2. Copie os arquivos para os caminhos correspondentes e faça commit.
3. Preserve o supabase-config.js já existente no repositório, pois ele não é incluído neste pacote-base.
4. Após publicar, abra Estatísticas e teste o seletor de semana.

Validação realizada: sintaxe JavaScript, estrutura HTML, referências dos gráficos e integridade do ZIP.


V10.22 — Os gráficos de composição mostram acumulados gerais e os gráficos históricos incluem todo o período registrado, independentemente da semana selecionada. Os KPIs e a tabela semanais continuam vinculados ao seletor.
```

## LEIA-ME-V10.21

```text
PLANEJADOR DE ESTUDOS V10.21 — GRÁFICOS DE ESTATÍSTICAS

O que mudou nesta versão
- Adiciona gráficos de evolução semanal de estudos e horas.
- Adiciona distribuição de horas por disciplina e estudos por prioridade na semana selecionada.
- Adiciona comparativo semanal de estudos e revisões e gráfico de questões respondidas.
- Os gráficos usam os registros reais de studySessions e são atualizados quando a semana selecionada muda.
- Não requer bibliotecas externas; funciona com o shell offline do PWA.

Publicação
1. Extraia o ZIP na pasta do repositório mantendo a estrutura.
2. Copie os arquivos para os caminhos correspondentes e faça commit.
3. Preserve o supabase-config.js já existente no repositório, pois ele não é incluído neste pacote-base.
4. Após publicar, abra Estatísticas e teste o seletor de semana.

Validação realizada: sintaxe JavaScript, estrutura HTML, referências dos gráficos e integridade do ZIP.
```

## LEIA-ME-V10.20

```text
PLANEJADOR DE ESTUDOS V10.20 — CARTÕES DE ESTATÍSTICAS SEMANAIS

Alterações desta versão:
- A tela Estatísticas agora tem uma seção de acumulado geral e uma seção de desempenho da semana.
- A nova seção semanal apresenta quatro cartões: horas, estudos, revisões e questões na semana selecionada.
- Os cartões semanais são calculados a partir das sessões registradas de segunda-feira a domingo.
- Mantido o detalhamento por prioridade e disciplina, com colunas semanais e subtotais filtráveis na tabela.
- Atualizado o cache do PWA para carregar os novos cartões.

Ao publicar, preserve o supabase-config.js já existente no repositório caso ele não esteja incluído neste pacote.


V10.20: adiciona seletor de semana na tela Estatísticas. A escolha atualiza os quatro cartões semanais e as colunas semanais por disciplina; o acumulado geral permanece inalterado.
```

## LEIA-ME-V10.19

```text
PLANEJADOR DE ESTUDOS V10.19 — CARTÕES DE ESTATÍSTICAS SEMANAIS

Alterações desta versão:
- A tela Estatísticas agora tem uma seção de acumulado geral e uma seção de desempenho da semana.
- A nova seção semanal apresenta quatro cartões: horas, estudos, revisões e questões na semana atual.
- Os cartões semanais são calculados a partir das sessões registradas de segunda-feira a domingo.
- Mantido o detalhamento por prioridade e disciplina, com colunas semanais e subtotais filtráveis na tabela.
- Atualizado o cache do PWA para carregar os novos cartões.

Ao publicar, preserve o supabase-config.js já existente no repositório caso ele não esteja incluído neste pacote.
```

## LEIA-ME-V10.18

```text
PLANEJADOR DE ESTUDOS V10.18 — NOTAS RECOLHIDAS, TÍTULO SEM EMOJI E ORDENAÇÃO POR DATA/HORA

Alterações:
- Removido o emoji colorido do título da aba do navegador e definido favicon vazio para evitar que o navegador volte a exibir esse caractere. Os ícones do PWA e da tela inicial foram preservados.
- No cartão Últimos estudos, quando recolhido, a nota aparece em uma linha separada abaixo do resumo principal, no mesmo padrão visual de Sugestões para os próximos estudos.
- Novas sessões salvam createdAt para ordenar registros do mesmo dia pela hora de registro. Datas que já contêm horário também são interpretadas.
- Para registros antigos sem horário, é preservada a ordem existente, pois não há um horário histórico confiável armazenado.
- Cache do PWA atualizado.

Ao publicar, preserve o supabase-config.js já existente no repositório caso ele não esteja incluído neste pacote.
```

## LEIA-ME-V10.17

```text
PLANEJADOR DE ESTUDOS V10.17 — FAVICON E RESUMO DOS CARTÕES

Alterações:
- Removidas as referências ao favicon da aba do navegador para não exibir o ícone azul claro ao lado do título. Os ícones do PWA (instalação/tela inicial) foram preservados.
- O resumo do cartão Últimos estudos agora inclui a nota da última sessão quando houver, usando o rótulo “Nota:”, para manter padrão com Sugestões para os próximos estudos.
- Corrigido o título da página para V10.17.
- Corrigida a versão exibida no cabeçalho via js/00-config.js para V10.17.
- Atualizado o nome do cache do service worker.

Ao publicar, preserve o supabase-config.js já existente no repositório se ele não estiver neste pacote.
```

## LEIA-ME-V10.16

```text
PLANEJADOR DE ESTUDOS V10.16 — CORREÇÃO DOS PAINÉIS

Correções desta versão:
- Restaurado o resumo do cartão “Sugestões para os próximos estudos” quando recolhido: disciplina e prioridade/percentual em destaque, com “Nota:” e a última anotação em linha separada.
- Corrigido um seletor CSS inválido que interrompia a inicialização dos painéis seguintes.
- “Últimas revisões” e “Revisões sugeridas” voltam a ter o controle de recolher/expandir.
- Atualizada a identificação do cache do PWA.

Publicação: copie os arquivos mantendo os caminhos do projeto e publique no GitHub. Preserve o seu supabase-config.js existente, se estiver configurado separadamente.
```

## LEIA-ME-V10.15

```text
Planejador de Estudos V10.15 — Ajuste visual dos cartões de sugestões

- Cartões abertos: removidos os indicadores de tópicos pendentes, horas e questões.
- Anotação amarela sem o cabeçalho “Nota da última aula”, no mesmo estilo compacto das anotações dos cartões Últimos estudos.
- Resumo recolhido: destaque de disciplina, prioridade e percentual preservado; nota exibida em nova linha com o rótulo “Nota:”.
- Cache do PWA atualizado.

Ao publicar, preserve o arquivo supabase-config.js existente no repositório, caso esteja configurado separadamente.
```

## LEIA-ME-V10.14

```text
Planejador de Estudos V10.14 — Correção do resumo recolhido

Alteração: no cartão “Sugestões para os próximos estudos”, quando recolhido, o nome da disciplina, a prioridade e o percentual concluído são destacados em negrito. A nota da última aula permanece separada em uma linha abaixo. O conteúdo do cartão aberto não foi alterado.

Copie os arquivos mantendo os caminhos originais. Preserve o supabase-config.js já existente no repositório, caso não esteja incluído no pacote.
```

## LEIA-ME-V10.13

```text
V10.13 — Correção do resumo recolhido das sugestões.

Os cartões internos de “Sugestões para os próximos estudos” voltaram ao formato anterior da V10.11, sem negrito adicional.
Quando o painel estiver recolhido, apenas o nome da disciplina, a prioridade e o percentual concluído ficam em negrito; a nota da última aula permanece em bloco separado.

Preserve o supabase-config.js já existente no repositório, pois ele não está incluído neste pacote.
```

## LEIA-ME-V10.12

```text
PLANEJADOR DE ESTUDOS V10.12 — AJUSTES DE INTERFACE

Alterações:
- Corrigida a versão apresentada para V10.12.
- Favicon com fundo azul escuro e livro branco, consistente com a identidade visual.
- Cartões Sugestões para os próximos estudos exibem a anotação da última aula quando disponível.
- O resumo do cartão de sugestões recolhido inclui a nota da última aula.
- Últimos estudos mostram o dia da semana abreviado após a data (ex.: 28/10/2026 (qua)).
- Texto longo de tópico/subtópico nos cartões Últimos estudos fica disponível ao passar o mouse (title/tooltip).
- Tipografia uniformizada e ampliada em Cronograma, Prioridades e Edital Verticalizado, seguindo a escala aprovada em Estatísticas.

Publicação: substitua os arquivos mantendo seus caminhos no repositório. Preserve o supabase-config.js já existente, pois ele não faz parte deste pacote.


Correção complementar da nota (V10.12):
- A sugestão usa somente a anotação do tópico ligado à sessão mais recente da disciplina, sem agregar notas de outras aulas.
- O rótulo 'Nota da última aula' fica em uma linha própria e o conteúdo da anotação aparece abaixo, com quebras de linha preservadas.
- Cache do PWA atualizado para carregar os arquivos corrigidos.


V10.12: destaque em negrito para nome da disciplina, prioridade e percentual concluído; resumo recolhido apresenta a nota em bloco separado.
```

## LEIA-ME-V10.11

```text
PLANEJADOR DE ESTUDOS V10.11 — AJUSTES DE INTERFACE

Alterações:
- Corrigida a versão apresentada para V10.11.
- Favicon com fundo azul escuro e livro branco, consistente com a identidade visual.
- Cartões Sugestões para os próximos estudos exibem a anotação da última aula quando disponível.
- O resumo do cartão de sugestões recolhido inclui a nota da última aula.
- Últimos estudos mostram o dia da semana abreviado após a data (ex.: 28/10/2026 (qua)).
- Texto longo de tópico/subtópico nos cartões Últimos estudos fica disponível ao passar o mouse (title/tooltip).
- Tipografia uniformizada e ampliada em Cronograma, Prioridades e Edital Verticalizado, seguindo a escala aprovada em Estatísticas.

Publicação: substitua os arquivos mantendo seus caminhos no repositório. Preserve o supabase-config.js já existente, pois ele não faz parte deste pacote.


Correção complementar da nota (V10.11):
- A sugestão usa somente a anotação do tópico ligado à sessão mais recente da disciplina, sem agregar notas de outras aulas.
- O rótulo 'Nota da última aula' fica em uma linha própria e o conteúdo da anotação aparece abaixo, com quebras de linha preservadas.
- Cache do PWA atualizado para carregar os arquivos corrigidos.
```

## LEIA-ME-V10.10-TIPOGRAFIA

```text
PLANEJADOR DE ESTUDOS V10.11 — AJUSTE DE LEGIBILIDADE

Alterações:
- Aumento de fontes auxiliares, legendas e títulos cinza que estavam pequenos.
- Padronização de textos de estatísticas, prioridades, cabeçalhos de tabela e gerenciamento de concursos.
- Contraste reforçado em textos secundários para desktop e celular.
- Mantida a hierarquia visual dos títulos principais e dos números de destaque.
- Cache do service worker atualizado para forçar a carga dos novos estilos.

Publicação:
1. Extraia o ZIP preservando os caminhos dos arquivos.
2. Copie os arquivos para o repositório, substituindo os anteriores.
3. Preserve seu supabase-config.js já existente no repositório, pois ele não faz parte do pacote-base recebido.
4. Publique e atualize o aplicativo. Se o PWA mantiver estilos antigos, feche e reabra ou atualize o app para renovar o cache.
```

## LEIA-ME-V10.9-AJUSTE-ICONE

```text
Ajuste visual V10.11

- O ícone do cabeçalho e da tela de autenticação agora usa o mesmo azul escuro do cabeçalho (#003a70), mantendo o símbolo branco.
- Removido o emoji do título da aba do navegador para evitar duplicidade visual com o ícone do cabeçalho/favicon.
- As demais funcionalidades foram preservadas.

Publique os arquivos mantendo seus caminhos originais no repositório. Se o PWA continuar exibindo o estilo antigo, atualize a página limpando o cache ou feche e reabra o aplicativo instalado.
```

## LEIA-ME-V10.9

```text
PLANEJADOR DE ESTUDOS V10.11 — ESTATÍSTICAS, GERENCIAMENTO DE CONCURSOS E IDENTIDADE VISUAL

Este pacote contém o código completo que estava disponível nos pacotes-fonte fornecidos, integrado à nova tela Estatísticas.

Principais alterações:
- Novo menu e tela Estatísticas, com totais gerais e tabela semanal por disciplina agrupada por prioridade.
- Busca de disciplina e totalizadores semanais dinâmicos conforme os resultados filtrados.
- Remoção da informação agregada de estudos dos cabeçalhos de prioridade e dos cartões “Últimos estudos” e “Sugestões para os próximos estudos”.
- Preservadas as alterações anteriores relativas ao layout responsivo e à resolução de conflitos de anotações.
- Versão atualizada para V10.11 e cache PWA renovado.
- Gerenciamento de concursos em Personalização → Gerenciar concursos, com confirmação, bloqueio para exclusão do último concurso e tombstone sincronizado para evitar restauração acidental pela nuvem.
- Marca visual com fundo azul e ícone branco, favicon, título do navegador com símbolo e ícones PWA em PNG/SVG.
- Manifesto PWA incluído neste pacote.

Publicação:
Extraia os arquivos mantendo a estrutura de pastas e envie-os ao repositório GitHub, substituindo os arquivos existentes.

Nota sobre arquivos de infraestrutura:
O pacote inclui manifest.webmanifest e ícones gerados para o Planejador. O arquivo supabase-config.js não estava presente no pacote-fonte recebido e contém a configuração do seu projeto; preserve o arquivo que já existe no seu repositório GitHub. Não substitua nem publique chaves privadas.

Estatísticas:
- Os acumulados gerais conciliam os totais do progresso por tópico com o histórico, evitando contar os mesmos registros duas vezes e preservando dados históricos.
- A semana começa na segunda-feira e termina no domingo, usando a data local do navegador.
- Uma disciplina aparece uma única vez, agrupada pela prioridade mais alta entre seus tópicos; seus totais incluem todos os registros da disciplina.
- Os totais de estudos e revisões são contagens distintas; horas e questões incluem as sessões de revisão. Os indicadores da semana são calculados a partir das sessões datadas.


Versão do código: V10.11.

Onde excluir concursos:
1. Abra o menu Personalização.
2. Role até Gerenciar concursos.
3. Clique em Excluir na linha do concurso e confirme.
O concurso ativo será trocado automaticamente por outro. O aplicativo não permite excluir o último concurso cadastrado.
```

## LEIA-ME-V10.8

```text
PLANEJADOR DE ESTUDOS V10.8 — IMPLEMENTAÇÃO DO MENU ESTATÍSTICAS

Este pacote contém o código completo que estava disponível nos pacotes-fonte fornecidos, integrado à nova tela Estatísticas.

Principais alterações:
- Novo menu e tela Estatísticas, com totais gerais e tabela semanal por disciplina agrupada por prioridade.
- Busca de disciplina e totalizadores semanais dinâmicos conforme os resultados filtrados.
- Remoção da informação agregada de estudos dos cabeçalhos de prioridade e dos cartões “Últimos estudos” e “Sugestões para os próximos estudos”.
- Preservadas as alterações anteriores relativas ao layout responsivo e à resolução de conflitos de anotações.
- Versão atualizada para V10.8 e cache PWA renovado.

Publicação:
Extraia os arquivos mantendo a estrutura de pastas e envie-os ao repositório GitHub, substituindo os arquivos existentes.

Nota sobre arquivos de infraestrutura:
Os pacotes-fonte fornecidos não continham supabase-config.js, manifest.webmanifest nem a pasta icons, embora o HTML/service worker os referenciem. Por segurança, este pacote não cria versões fictícias desses itens. Preserve no repositório os arquivos existentes de configuração do Supabase, manifesto e ícones.

Estatísticas:
- Os acumulados gerais conciliam os totais do progresso por tópico com o histórico, evitando contar os mesmos registros duas vezes e preservando dados históricos.
- A semana começa na segunda-feira e termina no domingo, usando a data local do navegador.
- Uma disciplina aparece uma única vez, agrupada pela prioridade mais alta entre seus tópicos; seus totais incluem todos os registros da disciplina.
- Os totais de estudos e revisões são contagens distintas; horas e questões incluem as sessões de revisão. Os indicadores da semana são calculados a partir das sessões datadas.
```

