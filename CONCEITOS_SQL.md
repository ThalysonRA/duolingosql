# Guia de conceitos do Curso de SQL

Este guia explica, com calma e exemplos, tudo o que aparece no curso. Os exemplos usam o banco da loja do curso:

- clientes (id, nome, cidade, estado, data_cadastro)
- produtos (id, nome, categoria, preco, estoque)
- pedidos (id, cliente_id, data, status)
- itens_pedido (id, pedido_id, produto_id, quantidade)
- funcionarios (id, nome, cargo, salario, gerente_id, departamento)

O curso usa SQLite, que roda dentro do navegador. Quase tudo vale também para outros bancos (PostgreSQL, MySQL, SQL Server); onde muda, avisamos.

---

## Parte 0 — Ideias de base

**Banco de dados relacional.** Os dados ficam em tabelas, parecidas com planilhas. Cada linha é um registro (um cliente, um pedido) e cada coluna é uma característica (nome, cidade).

**Chave primária (PRIMARY KEY).** Coluna que identifica cada linha de forma única, normalmente o `id`. Não se repete e não é vazia.

**Chave estrangeira (FOREIGN KEY).** Coluna que aponta para a chave primária de outra tabela. Em `pedidos.cliente_id`, cada valor aponta para um `clientes.id`. É assim que as tabelas se relacionam.

**Tipos de dado.** INTEGER (inteiro), REAL (decimal), TEXT (texto). Datas no SQLite são guardadas como texto no formato `2026-12-21`.

**Consulta.** Um pedido de informação ao banco. Ela lê, mas não altera nada. Já INSERT, UPDATE e DELETE alteram.

**Ordem de leitura x ordem de execução.** Escrevemos `SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT`, mas o banco executa nesta ordem: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Isso explica por que não dá para usar um apelido do SELECT dentro do WHERE.

---

## Parte 1 — Nível Iniciante

### SELECT e FROM: ler uma tabela
```sql
SELECT * FROM clientes;
```
`SELECT` diz o que mostrar, `FROM` diz de onde. O `*` significa todas as colunas. Termine sempre com `;`.

### Escolher colunas
```sql
SELECT nome, cidade FROM clientes;
```
Pedir só o que precisa deixa o resultado mais claro e mais rápido. Em sistemas reais, evite `*`.

### WHERE: filtrar linhas
```sql
SELECT * FROM produtos WHERE preco > 100;
```
Operadores: `=`, `<>` (diferente), `>`, `<`, `>=`, `<=`. Texto vai entre aspas simples: `WHERE cidade = 'Recife'`.

### AND, OR e IN
```sql
SELECT * FROM produtos WHERE categoria = 'Livros' AND preco < 50;
SELECT * FROM clientes WHERE estado IN ('PE', 'BA', 'CE');
```
`AND` exige as duas condições, `OR` basta uma, `IN` é um atalho para vários `OR` na mesma coluna. Quando misturar AND e OR, use parênteses: o AND é avaliado antes do OR.

### ORDER BY e LIMIT
```sql
SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 5;
```
`ASC` (padrão) ordena do menor para o maior; `DESC` do maior para o menor. `LIMIT` corta a quantidade de linhas. Sem ORDER BY, o banco não garante nenhuma ordem.

### LIKE: buscar parte do texto
```sql
SELECT * FROM clientes WHERE nome LIKE 'Ma%';
```
`%` substitui qualquer quantidade de caracteres; `_` substitui exatamente um. `'%silva%'` acha "silva" em qualquer posição.

### COUNT, SUM, AVG: funções de agregação
```sql
SELECT COUNT(*), SUM(estoque), AVG(preco) FROM produtos;
```
Agregar é resumir várias linhas em um valor. `COUNT(*)` conta linhas; `COUNT(coluna)` conta só as não vazias. `SUM` soma, `AVG` tira a média.

### GROUP BY: agrupar
```sql
SELECT categoria, COUNT(*) AS total FROM produtos GROUP BY categoria;
```
Forma um grupo por valor distinto e aplica a agregação em cada grupo. Regra de ouro: toda coluna do SELECT que não está dentro de uma agregação precisa estar no GROUP BY.

### HAVING: filtrar grupos
```sql
SELECT categoria, AVG(preco) FROM produtos GROUP BY categoria HAVING AVG(preco) > 80;
```
`WHERE` filtra linhas antes de agrupar; `HAVING` filtra grupos depois. Se a condição usa uma agregação, é HAVING.

### INSERT, UPDATE, DELETE
```sql
INSERT INTO clientes (nome, cidade, estado) VALUES ('Ana', 'Recife', 'PE');
UPDATE produtos SET preco = preco * 1.10 WHERE categoria = 'Livros';
DELETE FROM pedidos WHERE status = 'cancelado';
```
Cuidado máximo: **UPDATE e DELETE sem WHERE afetam a tabela inteira.** Antes de rodar, teste a condição com um SELECT.

---

## Parte 2 — Nível Intermediário

### JOIN: juntar tabelas
```sql
SELECT c.nome, p.data
FROM pedidos p
JOIN clientes c ON c.id = p.cliente_id;
```
O `ON` diz como as linhas se casam (chave estrangeira = chave primária). O JOIN comum (INNER) só devolve linhas que têm par nas duas tabelas. `c` e `p` são apelidos de tabela, que evitam repetir nomes longos e resolvem ambiguidade.

### LEFT JOIN: incluir quem não tem par
```sql
SELECT c.nome, p.id
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id;
```
Mantém todas as linhas da tabela da esquerda; onde não há par, as colunas da direita vêm como NULL. Para achar clientes sem pedido: `WHERE p.id IS NULL`.

### Juntando três ou mais tabelas
Encadeie JOINs: pedidos → itens_pedido → produtos. Cada JOIN novo tem seu próprio ON.

### Agregar com JOIN
```sql
SELECT c.nome, SUM(pr.preco * i.quantidade) AS total
FROM clientes c
JOIN pedidos p ON p.cliente_id = c.id
JOIN itens_pedido i ON i.pedido_id = p.id
JOIN produtos pr ON pr.id = i.produto_id
GROUP BY c.id, c.nome;
```
Primeiro junta, depois agrupa. Agrupe por `id` e `nome` para não misturar dois clientes homônimos.

### Subconsulta
Uma consulta dentro de outra, entre parênteses.
```sql
SELECT nome FROM produtos WHERE preco > (SELECT AVG(preco) FROM produtos);
```
Aqui a subconsulta devolve um único valor, usado na comparação.

### IN com subconsulta
```sql
SELECT nome FROM clientes WHERE id IN (SELECT cliente_id FROM pedidos);
```
A subconsulta devolve uma lista; o IN verifica se o valor está nela.

### CASE: se / senão
```sql
SELECT nome,
  CASE WHEN preco >= 200 THEN 'caro'
       WHEN preco >= 50  THEN 'médio'
       ELSE 'barato' END AS faixa
FROM produtos;
```
Avalia de cima para baixo e usa o primeiro WHEN verdadeiro. Sem ELSE, o que não casar vira NULL.

### Datas com strftime
```sql
SELECT strftime('%Y-%m', data) AS mes, COUNT(*) FROM pedidos GROUP BY mes;
```
`%Y` ano, `%m` mês, `%d` dia. Muito usada para relatórios por mês. (Em PostgreSQL seria `to_char` ou `date_trunc`.)

### NULL e COALESCE
NULL significa "desconhecido/ausente", não zero nem texto vazio. Comparar com `=` não funciona: use `IS NULL` e `IS NOT NULL`. Qualquer conta com NULL resulta em NULL.
```sql
SELECT nome, COALESCE(estado, 'sem estado') FROM clientes;
```
`COALESCE` devolve o primeiro valor não nulo da lista.

---

## Parte 3 — Nível Avançado

### CTE: WITH
```sql
WITH totais AS (
  SELECT cliente_id, COUNT(*) AS qtd FROM pedidos GROUP BY cliente_id
)
SELECT c.nome, t.qtd FROM clientes c JOIN totais t ON t.cliente_id = c.id;
```
CTE é uma consulta com nome, válida só para aquele comando. Deixa o código legível, em etapas, em vez de subconsultas aninhadas.

### Funções de janela
Calculam sobre um conjunto de linhas **sem colapsá-las** (diferente do GROUP BY). A sintaxe é `função() OVER (PARTITION BY ... ORDER BY ...)`. `PARTITION BY` divide em grupos; `ORDER BY` ordena dentro do grupo.

- **ROW_NUMBER()**: numera 1, 2, 3... sem repetir, mesmo em empate.
- **RANK()**: empates recebem a mesma posição e a seguinte "pula" (1, 1, 3). `DENSE_RANK()` não pula (1, 1, 2).
- **Soma acumulada**: `SUM(valor) OVER (ORDER BY data)`.
- **LAG(coluna)**: valor da linha anterior; `LEAD` é o da próxima. Ótimo para variação entre períodos.
- **FIRST_VALUE(coluna)**: primeiro valor da janela.
- **NTILE(n)**: divide em n faixas de tamanho parecido (quartis, por exemplo).
- **Agregação em janela e média móvel**: `AVG(valor) OVER (ORDER BY data ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)` calcula a média das três últimas linhas.
- **Participação no total (%)**: `valor * 100.0 / SUM(valor) OVER ()`.

Padrão clássico "o mais caro de cada categoria": numere com ROW_NUMBER particionando por categoria e filtre `= 1` numa CTE (janelas não podem ser usadas direto no WHERE).

### EXISTS, NOT EXISTS e subconsulta correlacionada
```sql
SELECT c.nome FROM clientes c
WHERE EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id);
```
Subconsulta **correlacionada** usa colunas da consulta externa e é reavaliada por linha. EXISTS só pergunta "há alguma linha?". `NOT EXISTS` acha quem não tem, e é mais seguro que `NOT IN` quando pode haver NULL.

### Acima da média do grupo
Compare cada linha com a média do próprio grupo usando subconsulta correlacionada ou uma janela (`AVG(salario) OVER (PARTITION BY departamento)`).

### CTE recursiva
```sql
WITH RECURSIVE equipe(id, nome, nivel) AS (
  SELECT id, nome, 0 FROM funcionarios WHERE gerente_id IS NULL
  UNION ALL
  SELECT f.id, f.nome, e.nivel + 1 FROM funcionarios f JOIN equipe e ON f.gerente_id = e.id
)
SELECT * FROM equipe;
```
Tem uma parte inicial (âncora) e uma parte que se repete usando o resultado anterior, até não haver mais linhas. Serve para hierarquias (chefe e subordinados) e para gerar sequências (1, 2, 3...).

### VIEW: consulta com nome
```sql
CREATE VIEW vendas_por_cliente AS SELECT ...;
SELECT * FROM vendas_por_cliente;
```
Guarda a consulta, não os dados. Reaproveita lógica e simplifica o uso.

### Índices
```sql
CREATE INDEX idx_pedidos_cliente ON pedidos(cliente_id);
```
Um índice é como o índice remissivo de um livro: acelera buscas, filtros e JOINs na coluna, mas ocupa espaço e deixa INSERT/UPDATE um pouco mais lentos. Indexe colunas muito usadas em WHERE e JOIN.

### EXPLAIN QUERY PLAN
```sql
EXPLAIN QUERY PLAN SELECT * FROM pedidos WHERE cliente_id = 5;
```
Mostra como o banco pretende executar. `SCAN` lê a tabela toda (lento em tabelas grandes); `SEARCH ... USING INDEX` usa o índice (rápido).

---

## Parte 4 — Conceitos extras do curso

### Filtros e expressões
- **DISTINCT**: remove repetidos (`SELECT DISTINCT cidade FROM clientes`).
- **BETWEEN a AND b**: intervalo, incluindo as pontas.
- **IS NULL / IS NOT NULL**: testar vazio.
- **Apelidos (AS)** e contas: `preco * quantidade AS total`.
- **MIN e MAX**: menor e maior valor.
- **ROUND(x, 2)**: arredonda para 2 casas.

### Texto
- `UPPER`, `LOWER`, `LENGTH`: caixa alta, baixa e tamanho.
- `||`: concatena (`nome || ' - ' || cidade`).
- `SUBSTR(texto, início, tamanho)` e `INSTR(texto, trecho)`: recortar e localizar.
- `REPLACE(texto, velho, novo)`: trocar trechos.

### Conversão e segurança de contas
- **CAST(x AS tipo)**: troca o tipo (`CAST('10' AS INTEGER)`).
- **NULLIF(a, b)**: devolve NULL se a = b. Evita divisão por zero: `total / NULLIF(qtd, 0)`.
- **Diferença entre datas**: `julianday(data2) - julianday(data1)` dá dias.

### Paginação
`LIMIT 10 OFFSET 20` pula 20 linhas e traz as 10 seguintes (página 3 de 10 itens). Sempre com ORDER BY.

### Operações de conjunto
- **UNION**: empilha resultados e remove duplicados (`UNION ALL` mantém).
- **INTERSECT**: só o que aparece nos dois.
- **EXCEPT**: o que está no primeiro e não no segundo.
As consultas precisam ter o mesmo número de colunas e tipos compatíveis.

### Mais sobre JOIN
- **Self join**: a tabela com ela mesma, usando dois apelidos (funcionário e seu gerente).
- **CROSS JOIN**: todas as combinações possíveis (produto cartesiano).
- **GROUP BY com várias colunas**: um grupo por combinação (estado + cidade).
- **HAVING depois de JOIN**: filtra os grupos já agregados.

### Pivô com CASE
```sql
SELECT categoria,
  SUM(CASE WHEN preco < 50 THEN 1 ELSE 0 END) AS baratos,
  SUM(CASE WHEN preco >= 50 THEN 1 ELSE 0 END) AS caros
FROM produtos GROUP BY categoria;
```
Transforma valores em colunas.

### GROUP_CONCAT
Junta vários valores de um grupo numa única célula: `GROUP_CONCAT(nome, ', ')`. (No PostgreSQL: `string_agg`.)

### Modificar dados com mais recursos
- **INSERT de várias linhas**: `VALUES (...), (...), (...)`.
- **UPSERT**: `INSERT ... ON CONFLICT(id) DO UPDATE SET ...` insere ou, se já existe, atualiza.
- **DELETE com subconsulta**: apagar com base em outra consulta.

---

## Parte 5 — Estrutura e integridade

### CREATE TABLE e ALTER TABLE
```sql
CREATE TABLE alunos (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, email TEXT UNIQUE);
ALTER TABLE alunos ADD COLUMN telefone TEXT;
```
CREATE define a estrutura; ALTER muda depois de criada.

### Restrições (constraints)
- **NOT NULL**: obrigatório.
- **UNIQUE**: não repete.
- **CHECK**: regra livre (`CHECK (nota BETWEEN 0 AND 10)`).
- **PRIMARY KEY** e **FOREIGN KEY**: identidade e relacionamento. A chave estrangeira impede, por exemplo, uma nota para um aluno que não existe (no SQLite, ative com `PRAGMA foreign_keys = ON`).

### Modelagem: muitos para muitos
Quando um aluno cursa várias disciplinas e cada disciplina tem vários alunos, crie uma **tabela de ligação** com as duas chaves estrangeiras (`matriculas(aluno_id, disciplina_id)`). Relações 1 para N usam uma chave estrangeira no lado "N". Cada fato deve ser guardado em um só lugar: isso é a base da normalização.

### Transações: BEGIN, COMMIT, ROLLBACK
```sql
BEGIN;
UPDATE contas SET saldo = saldo - 100 WHERE id = 1;
UPDATE contas SET saldo = saldo + 100 WHERE id = 2;
COMMIT;   -- confirma; ROLLBACK desfaz tudo
```
Uma transação agrupa comandos que precisam acontecer **todos ou nenhum**. É a ideia de "atomicidade" das propriedades ACID (Atomicidade, Consistência, Isolamento, Durabilidade).

### TRIGGER: ação automática
```sql
CREATE TRIGGER baixa_estoque AFTER INSERT ON itens_pedido
BEGIN
  UPDATE produtos SET estoque = estoque - NEW.quantidade WHERE id = NEW.produto_id;
END;
```
Dispara sozinho antes ou depois de INSERT, UPDATE ou DELETE. `NEW` e `OLD` representam a linha nova e a antiga. Use com moderação: lógica escondida é difícil de depurar.

---

## Parte 6 — Como pensar numa consulta (método)

1. **Entenda a pergunta** e diga qual é a linha do resultado ("um cliente por linha").
2. **Ache as tabelas** que têm os dados e como se ligam (chaves).
3. **Monte o FROM e os JOINs** primeiro, confira com `SELECT *` e `LIMIT`.
4. **Filtre** com WHERE.
5. **Agrupe/agregue** se a pergunta pede totais, médias, contagens.
6. **Refine**: HAVING, ORDER BY, LIMIT.
7. **Teste com números conhecidos** (um caso que você calcula de cabeça).
8. Se ficou grande, **quebre em CTEs**.

## Erros comuns
- Esquecer o WHERE em UPDATE/DELETE.
- Usar `= NULL` em vez de `IS NULL`.
- Coluna no SELECT fora do GROUP BY.
- JOIN duplicando linhas e inflando somas (confira a contagem).
- `NOT IN` com NULL na subconsulta (prefira `NOT EXISTS`).
- Divisão inteira: `5 / 2` dá 2 em inteiros; use `5 * 1.0 / 2`.
- Comparar datas em formato diferente de `AAAA-MM-DD`.

## Glossário rápido
- **Linha / registro**: uma entrada na tabela. **Coluna / campo**: uma característica.
- **Agregação**: resumir várias linhas num valor.
- **Subconsulta**: consulta dentro de outra.
- **CTE**: consulta nomeada com WITH.
- **Janela (window)**: conjunto de linhas sobre o qual a função calcula sem agrupar.
- **Índice**: estrutura que acelera buscas.
- **View**: consulta salva com nome.
- **Transação**: grupo de comandos tudo-ou-nada.
- **Normalização**: organizar tabelas para não repetir informação.

## Para estudar
Refaça no curso as lições de cada parte, depois tente os desafios e projetos sem olhar a solução. Use o Laboratório para inventar suas próprias perguntas sobre o banco da loja e da escola: ler o resultado e se perguntar "por que veio isso?" é o que mais ensina.
