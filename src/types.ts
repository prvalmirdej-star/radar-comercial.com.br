/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  SALES = 'sales',
  MANAGER = 'manager',
  SUPERVISOR = 'supervisor',
}

export enum QuoteStatus {
  OPEN = 'open',
  CLOSED = 'closed',
  LOST = 'lost',
}

export enum LossReason {
  PRICE = 'Preço',
  TERM = 'Prazo/Entrega',
  RESEARCH = 'Pesquisando',
  COMPETITION = 'Concorrência',
  NOT_INTERESTED = 'Desistiu',
  OTHER = 'Outro',
}

export enum PendingReason {
  CREDIT_CARD = 'Cartão/Limite',
  PAYMENT = 'Aguardando Pagamento',
  RESEARCH = 'Pesquisando',
  RENOVATION = 'Reforma/Obra',
  OTHER = 'Outro',
}

export interface QuoteHistoryEvent {
  id: string;
  type: 'creation' | 'transfer' | 'status_change' | 'note' | 'interaction';
  description: string;
  user: string;
  timestamp: string;
  metadata?: any;
}

export interface Quote {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  product: string;
  category: string;
  value: number;
  validityDate: string; // Budget validity
  followUpDate: string; // Return date
  status: QuoteStatus;
  lossReason?: LossReason;
  pendingReason?: PendingReason;
  otherReason?: string;
  notes?: string;
  salespersonId: string;
  salespersonName: string;
  storeId: string;
  originalStoreId?: string; // Where it was first created
  history: QuoteHistoryEvent[];
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  storeId?: string;
  storeName?: string;
  lastAccess?: string;
}

export interface LayoutSettings {
  isSidebarCollapsed: boolean;
  isZenMode: boolean;
  dashboardModules: string[];
  activeModule: string | null;
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'info' | 'warning' | 'success' | 'danger';
  link?: string;
}

export interface Store {
  id: string;
  name: string;
  city: string;
}
