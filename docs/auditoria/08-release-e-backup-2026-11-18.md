# Release e ensaio de recuperação — 18/11/2026

## Estado da mudança

O artefato candidato é o commit `f462db1699111b29e72c0083a3854b2828b40cec` da branch `audit/seguranca-estabilidade-20261117`. A árvore de trabalho foi revisada e fechada antes do commit. A execução [CI 44288671974](https://github.com/adrianosaraivaoficial/https-github.com-adrianosaraivaoficial-aladay-cardapio/actions/runs/44288671974) aprovou validação e publicação. A imagem recebeu a tag `sha-f462db1699111b29e72c0083a3854b2828b40cec` e o label OCI `org.opencontainers.image.revision` com esse SHA.

| Referência | Digest imutável |
| --- | --- |
| Candidata publicada em GHCR | `ghcr.io/adrianosaraivaoficial/https-github.com-adrianosaraivaoficial-aladay-cardapio@sha256:f58c11113e2e3dc075c3de48ea8934303da82b5dfac3a9dc57b7747ad46f80db` |
| Em execução no serviço `agencia_cardapio-app`, conforme inspeção anterior da tarefa Swarm | `easypanel/agencia/cardapio-app@sha256:6c77d05bae11d5ecd0439c96c163a6c2e5903f6b9f9ced255b2219762785d86a` |

Os digests diferem. A imagem candidata **não foi implantada**. O CI usa PostgreSQL 17; a VPS usa PostgreSQL 18.6. Nenhuma migração, alteração de schema, credencial, webhook ou rota foi executada na produção nesta etapa. O congelamento dessas mudanças deve permanecer durante uma futura janela de rollout; a janela ainda não começou.

## Backups PostgreSQL da VPS

Antes desta execução, a tela Backups do EasyPanel não mostrava backups dos três serviços PostgreSQL. Foram configurados e executados backups manuais com o provedor `Local Disk` (retenção configurada de 7 dias). Conforme a [documentação do EasyPanel](https://easypanel.io/docs/backups/database), os arquivos `.sql.gz` são dumps `pg_dump` em formato custom comprimidos com gzip. Estão no **mesmo servidor**, sem confirmação de agenda automática ou de cópia externa:

| Serviço | Backup manual concluído (UTC) | Arquivo no provedor | Tamanho |
| --- | --- | --- | --- |
| `agpostgres` | 11:02:55 | `agencia/agpostgres/2026-11-18T11:02:54.102Z.sql.gz` | 382 kB |
| `n8n-db` | 11:04:06 | `agencia/n8n-db/2026-11-18T11:04:02.096Z.sql.gz` | 13,2 MB |
| `evolution-api-db` | 11:04:45 | `agencia/evolution-api-db/2026-11-18T11:04:41.873Z.sql.gz` | 9,85 MB |

Também foram produzidos dumps custom com `pg_dump -Fc --no-owner --no-acl`. Cada comando terminou com código zero, `pg_restore --list` abriu o catálogo e `sha256sum` calculou o checksum. Os arquivos estão em `/tmp` **dentro dos respectivos containers**: são temporários e não substituem os backups externos.

| Serviço | Dump custom (UTC) | Tamanho | SHA-256 | Duração do dump |
| --- | --- | --- | --- | --- |
| `agpostgres` | `/tmp/aladay-pre-rollout-20261118T222440Z.dump` | 457 kB | `0262cd89182b21e0deba413f1d86540e56587ac7cc060454f4d2d3a6fb631f6f` | 0,357 s |
| `n8n-db` | `/tmp/n8n-pre-rollout-20261118T222818Z.dump` | 18 MB | `3c60bdc1c28b40786932cd782c66f14a352cc7e9085223e969307278b36881ea` | 3,571 s |
| `evolution-api-db` | `/tmp/evolution-pre-rollout-20261118T223001Z.dump` | 9,5 MB | `d63a964a251869af5a86e202fb6153db83fe7950519e8f7f162d70a48459f989` | 4,486 s |

## Ensaio de restauração

Cada dump atualizado foi restaurado com `pg_restore --exit-on-error --no-owner --no-acl` em uma instância PostgreSQL 18 temporária, com `PGDATA` sob `/tmp`, diretório de socket próprio, porta própria e `listen_addresses` vazio. A instância de teste rodou no mesmo container do respectivo banco ativo, mas usou processo e diretório de dados separados. Antes da restauração, `SHOW data_directory` confirmou o destino temporário. **Nenhum restore foi apontado ao servidor PostgreSQL ativo.** As três instâncias temporárias foram paradas após a verificação. O ensaio não cobre recuperação em outro host.

| Serviço | Duração do restore | Resultado da cópia restaurada |
| --- | --- | --- |
| `agpostgres` | 2,214 s, término 22:24:59 UTC | Código zero; 39 tabelas públicas, 1 tenant, 0 pedidos, 0 eventos de outbox. `schema_migrations` não existe nessa cópia. |
| `n8n-db` | 9,513 s, término 22:29:14 UTC | Código zero; 160 tabelas públicas, 26 workflows, 16 registros de credenciais. |
| `evolution-api-db` | 4,262 s, término 22:30:47 UTC | Código zero; 37 tabelas públicas, 2 instâncias. |

Esses tempos medem apenas `pg_restore`; não são RTO de serviço. O ponto de recuperação demonstrado por cada dump é o horário de início do respectivo `pg_dump`. Os componentes continuaram recebendo gravações e os snapshots não são transacionais entre serviços, portanto **não há RPO global comprovado**. O banco da aplicação não contém o ledger `schema_migrations`; o ensaio de migração em cópia de produção permanece fora desta etapa.

## Redis, n8n e Evolution API

- `agredis`: 0 chaves no momento da consulta. Configuração observada: RDB em `/data/dump.rdb`, `save 3600 1 300 100 60 10000`, `appendonly=no`. `BGSAVE` de 22:27:33 UTC terminou com `rdb_last_bgsave_status:ok`; arquivo de 89 bytes no volume persistente `/etc/easypanel/projects/agencia/agredis/data`.
- `evolution-api-redis`: 3 chaves. Mesma política RDB, sem AOF. `BGSAVE` de 22:27:03 UTC terminou com `rdb_last_bgsave_status:ok`; arquivo de 777.794 bytes no volume persistente `/etc/easypanel/projects/agencia/evolution-api-redis/data`.
- `n8n`: o volume `data` está montado em `/home/node/.n8n`. O backup manual `Local Disk: agencia/n8n-volume-data` terminou às 22:31:56 UTC, com 13,8 MB; o log mostra 692/692 verificações e `Success`. Isso inclui o volume, mas não comprova que as variáveis e segredos do serviço foram exportados.
- `Evolution API`: o volume `instances` está montado em `/evolution/instances`. A inspeção mostrou dois diretórios de instância, nenhum arquivo e 12 KB. A tentativa de backup de volume no EasyPanel às 11:07 UTC falhou porque o `rclone` não encontrou o diretório de destino após não transferir arquivos. Não há backup de volume concluído. Os dados persistentes observados ficam principalmente em `evolution-api-db` e `evolution-api-redis`.
- A exportação de configuração de serviço pela função de snapshot do EasyPanel retornou que o serviço precisaria ser parado. Não foi interrompido nenhum serviço ativo para exportar configuração. Nenhuma credencial ou valor de variável foi colocado neste relatório.

## Portão para o rollout

**Pendente:** definir armazenamento fora da VPS e método/chave de criptografia; copiar para lá os três dumps custom, os arquivos RDB e o volume do n8n; verificar checksum depois da transferência; obter cópia protegida das configurações necessárias para recuperação. O `Local Disk` compartilha o domínio de falha da VPS, e os dumps em `/tmp` podem desaparecer com a troca de containers. A exportação do volume vazio da Evolution deve ser resolvida ou documentada no procedimento de recuperação.

Até esse portão estar fechado, a imagem publicada permanece apenas candidata. Não houve atualização do serviço `cardapio-app`, nem migração ou teste de restauração sobre qualquer banco ativo.
