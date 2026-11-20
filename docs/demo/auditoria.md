# Auditoria anterior à implementação — Aladay 2.0

- SPA React 19/TypeScript/Vite; entrada `src/main.tsx`, roteamento por estado e History em `src/App.tsx`. Backend Express monolítico em `server.ts`, PostgreSQL, autenticação de sessão e integrações Asaas/Evolution.
- Landing: `src/components/LandingPageView.tsx`, estilos `landingV2.css`, identidade oficial compartilhada por `SiteChromeV2.tsx`.
- CTA interativa recebia `onNavigateToDemoMenu={() => handleNavigateSafely('consumer')}`. O destino era a visão operacional do tenant em memória, sem rota nem sessão demonstrativa. Outra CTA dizia “cardápio real de demonstração”.
- `ConsumerMenuView.tsx` combina carrinho, opções, checkout, analytics, upsell e POST `/api/v1/orders/checkout`; por isso sua reutilização direta não é segura. `PixPaymentModal.tsx` integra cobrança; não deve ser importado pela demo.
- Painel operacional: `RestaurantAdminView.tsx`; pedidos e status sincronizados por `App.tsx`. Não reutilizar sua camada de dados na demo.
- `server.ts`: `canAccessTenant` valida papel, slug e ID; middleware valida sessão no PostgreSQL, CSRF para mutações com cookie; `requireOrderAccess` consulta o pedido com escopo. Isto é auditoria estática, não certificação de segurança completa.
- Testes existentes: node:test via `scripts/run-tests.mjs`, integração separada, Playwright. E2E operacional exige PostgreSQL descartável com sufixo `_test`.

## Impacto e decisão estrutural

Selecionar `/demo` no ponto de entrada antes de importar App e instalar sessionFetch. Isso impede montagem de efeitos operacionais na demonstração. Rotas `/demo`, `/demo/cardapio`, `/demo/painel`; o primeiro é a própria visão do cardápio. Não haverá terceira visão/KDS/relatórios.

Persistência exclusiva no IndexedDB `aladay-demo-v1`, sem credenciais, tenant ou endpoints. Uma sessão por perfil/origem do navegador, compartilhada por suas abas; perfis/contextos distintos são isolados. Transações serializam alterações; BroadcastChannel apenas avisa releitura. Foco/visibilidade atualizam abas sem BroadcastChannel. Reiniciar troca sessionId e limpa carrinho/pedidos atomicamente. Storage não concede autorização operacional.

Riscos: armazenamento indisponível impede checkout com erro explícito; persistência permanece até reiniciar/limpar dados do navegador; pessoas que compartilham perfil compartilham a simulação. Nenhuma migração, alteração de backend, segredo ou deploy planejado. Reutilizar marca, ícones e ativo local; componentes operacionais não serão importados.
