import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3, Bike, BookOpen, ChevronDown, CreditCard, LayoutDashboard, LayoutGrid, LogOut, Menu,
  MessageSquare, Monitor, Moon, Package, PanelLeftClose, PanelLeftOpen, Settings, ShieldCheck,
  Store, Sun, Tags, UserRound, Users, Utensils, X, Zap,
} from 'lucide-react';
import type { AuthUser, RestaurantTenant } from '../../types';
import { SiteBrandV2 } from '../SiteChromeV2';
import './members.css';

export const memberPages = {
  overview: { label: 'Visão geral', description: '', icon: LayoutDashboard },
  kds: { label: 'Pedidos', description: 'Acompanhe o preparo e atualize o status dos pedidos.', icon: LayoutGrid },
  storefront: { label: 'Cardápio digital', description: 'Confira e compartilhe o cardápio que seus clientes acessam.', icon: BookOpen },
  menu: { label: 'Produtos', description: 'Gerencie preços, disponibilidade e opções do cardápio.', icon: Package },
  categories: { label: 'Categorias', description: 'Organize as seções do cardápio e a ordem de exibição.', icon: Tags },
  tables: { label: 'Mesas e QR Codes', description: 'Gerencie comandas, atendimento no salão e QR Codes.', icon: Utensils },
  crm: { label: 'CRM & Clientes', description: 'Gerencie cadastros e preferências de comunicação.', icon: Users },
  whatsapp: { label: 'WhatsApp', description: 'Gerencie a conexão, o atendimento e as notificações.', icon: MessageSquare },
  ifood: { label: 'iFood', description: 'Acompanhe a integração e os pedidos recebidos pelo iFood.', icon: Bike },
  intelligence: { label: 'Inteligência', description: 'Importe cardápios, acompanhe métricas e gerencie sugestões e avaliações.', icon: Zap },
  reports: { label: 'Relatórios', description: 'Analise vendas, desempenho e produtos.', icon: BarChart3 },
  billing: { label: 'Assinatura e pagamentos', description: 'Consulte o plano, as cobranças e as configurações de pagamento.', icon: CreditCard },
  settings: { label: 'Configurações', description: 'Gerencie a identidade, os horários e a operação do restaurante.', icon: Settings },
  super_subscriptions: { label: 'Restaurantes e assinaturas', description: 'Acompanhe os estabelecimentos e as assinaturas da plataforma.', icon: ShieldCheck },
  account: { label: 'Minha conta', description: 'Consulte seu perfil e gerencie a sessão.', icon: UserRound },
} as const;

export type MemberPage = keyof typeof memberPages;
export type MemberNavGroup = { title?: string; pages: MemberPage[] };
type Theme = 'system' | 'light' | 'dark';
const themeOptions = [
  { value: 'system', label: 'Sistema', icon: Monitor },
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
] as const;
export const memberRoleNames: Record<AuthUser['role'], string> = {
  SUPER_ADMIN: 'Super Admin',
  TENANT_OWNER: 'Proprietário',
  KITCHEN_STAFF: 'Equipe de cozinha',
};

function readPreference(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function savePreference(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* A preference can still be used for this visit. */ }
}

interface MemberShellProps {
  page: MemberPage;
  groups: MemberNavGroup[];
  tenant: RestaurantTenant;
  tenants: RestaurantTenant[];
  user?: AuthUser;
  trialDays?: number;
  onNavigate: (page: MemberPage) => void;
  onSelectTenant?: (tenant: RestaurantTenant) => void;
  onHome: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export function MemberShell({
  page, groups, tenant, tenants, user, trialDays, onNavigate, onSelectTenant, onHome, onLogout, children,
}: MemberShellProps) {
  const [collapsed, setCollapsed] = useState(() => readPreference('aladay_members_sidebar') === 'collapsed');
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = readPreference('aladay_members_theme');
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const navigatedFromDrawer = useRef(false);
  const heading = useRef<HTMLElement>(null);
  const themeMenu = useRef<HTMLDetailsElement>(null);
  const initials = (user?.name || 'Conta').trim().split(/\s+/).slice(0, 2).map(name => name[0]).join('').toUpperCase();

  useEffect(() => {
    const media = matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (media.matches) setDrawerOpen(false); };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (drawerOpen && !element?.open) {
      element?.showModal();
      drawerClose.current?.focus();
    }
    if (!drawerOpen && element?.open) element.close();
  }, [drawerOpen]);

  function navigate(nextPage: MemberPage) {
    navigatedFromDrawer.current = drawerOpen;
    setDrawerOpen(false);
    onNavigate(nextPage);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function sidebar(mobile: boolean) {
    const compact = !mobile && collapsed;
    const canSelect = user?.role === 'SUPER_ADMIN' && tenants.length > 1 && onSelectTenant;
    return <>
      <div className="member-sidebar-top">
        <button type="button" className="member-brand" aria-label="Página inicial da Aladay" onClick={onHome}>
          <SiteBrandV2 />
        </button>
        {mobile && <button type="button" ref={drawerClose} className="member-icon-button" aria-label="Fechar navegação" onClick={() => setDrawerOpen(false)}><X size={20} /></button>}
      </div>
      <div className="member-restaurant" title={tenant.name}>
        <span className="member-avatar"><Store size={18} aria-hidden="true" /></span>
        {canSelect ? <>
          <select aria-label="Restaurante em foco" value={tenant.slug} onChange={event => {
            const selected = tenants.find(restaurant => restaurant.slug === event.target.value);
            if (selected) onSelectTenant(selected);
          }}>
            {!tenants.some(restaurant => restaurant.slug === tenant.slug) && <option value={tenant.slug}>{tenant.name}</option>}
            {tenants.map(restaurant => <option key={restaurant.slug} value={restaurant.slug}>{restaurant.name}</option>)}
          </select>
          <ChevronDown className="member-restaurant-chevron" size={14} aria-hidden="true" />
        </> : <div className="member-restaurant-copy">
          <strong>{tenant.name}</strong>
          <span>{trialDays ? `Teste grátis · ${trialDays} d restantes` : 'Restaurante'}</span>
        </div>}
      </div>
      <nav className="member-nav" aria-label="Módulos do painel">
        {groups.map(group => <div className="member-nav-group" key={group.title ?? 'overview'}>
          {group.title && <p className="member-nav-label">{group.title}</p>}
          {group.pages.map(id => {
            const { label, icon: Icon } = memberPages[id];
            return <button key={id} type="button" className="member-nav-item" aria-current={page === id ? 'page' : undefined}
              aria-label={label} title={compact ? label : undefined} onClick={() => navigate(id)}>
              <Icon size={18} aria-hidden="true" /><span>{label}</span>
            </button>;
          })}
        </div>)}
      </nav>
      <div className="member-sidebar-footer">
        {!mobile && <button type="button" className="member-nav-item member-collapse" title={compact ? 'Expandir menu' : undefined}
          aria-label={compact ? 'Expandir menu' : 'Recolher menu'} aria-expanded={!compact} onClick={() => {
            setCollapsed(!collapsed);
            savePreference('aladay_members_sidebar', collapsed ? 'expanded' : 'collapsed');
          }}>
          {compact ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}<span>Recolher menu</span>
        </button>}
        <div className="member-account">
          <button type="button" className="member-profile" aria-label="Minha conta" title={compact ? 'Minha conta' : undefined} onClick={() => navigate('account')}>
            <span className="member-avatar">{initials}</span>
            <span className="member-profile-copy"><strong>{user?.name || 'Minha conta'}</strong><span>{user && memberRoleNames[user.role]}</span></span>
          </button>
          <button type="button" className="member-icon-button" aria-label="Sair" title="Sair" onClick={onLogout}><LogOut size={17} /></button>
        </div>
      </div>
    </>;
  }

  return <div className="member-area" data-theme={theme} data-sidebar={collapsed ? 'collapsed' : 'expanded'}>
    <a className="member-skip" href="#member-content">Ir para o conteúdo</a>
    <aside className="member-sidebar" aria-label="Área de membros">{sidebar(false)}</aside>
    <dialog id="member-drawer" ref={dialog} className="member-drawer" aria-label="Navegação da área de membros"
      onClose={() => {
        setDrawerOpen(false);
        if (!navigatedFromDrawer.current) mobileTrigger.current?.focus();
        navigatedFromDrawer.current = false;
      }}
      onClick={event => { if (event.target === event.currentTarget) setDrawerOpen(false); }}>
      {drawerOpen && <aside className="member-drawer-inner">{sidebar(true)}</aside>}
    </dialog>
    <div className="member-workspace">
      <header className="member-topbar">
        <button type="button" ref={mobileTrigger} className="member-icon-button member-menu-toggle" aria-label="Abrir navegação"
          aria-expanded={drawerOpen} aria-controls="member-drawer" onClick={() => setDrawerOpen(true)}><Menu size={22} /></button>
        <div className="member-breadcrumb">
          <span>Área de membros</span><span aria-hidden="true">/</span><strong>{memberPages[page].label}</strong>
        </div>
        <div className="member-topbar-actions">
          <details className="member-theme" ref={themeMenu} onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }} onKeyDown={event => {
            if (event.key === 'Escape') {
              themeMenu.current?.querySelector('summary')?.focus();
              if (themeMenu.current) themeMenu.current.open = false;
            }
          }}>
            <summary role="button" className="member-icon-button" aria-label="Tema da interface" title="Tema da interface">
              {theme === 'system' ? <Monitor size={18} /> : theme === 'light' ? <Sun size={18} /> : <Moon size={18} />}
            </summary>
            <div className="member-theme-options">
              {themeOptions.map(({value,label,icon: Icon}) => <button type="button" key={value}
                aria-pressed={theme === value} onClick={() => {
                  setTheme(value);
                  savePreference('aladay_members_theme', value);
                  themeMenu.current?.querySelector('summary')?.focus();
                  if (themeMenu.current) themeMenu.current.open = false;
                }}><Icon size={16} />{label}</button>)}
            </div>
          </details>
          <button type="button" className="member-avatar member-top-account" aria-label="Abrir perfil" title="Abrir perfil" onClick={() => navigate('account')}>{initials}</button>
        </div>
      </header>
      <main id="member-content" className="member-content" ref={heading} tabIndex={-1}>
        {page !== 'overview' && <div className="member-page-heading">
          <h1>{memberPages[page].label}</h1><p>{memberPages[page].description}</p>
        </div>}
        {children}
      </main>
    </div>
  </div>;
}
