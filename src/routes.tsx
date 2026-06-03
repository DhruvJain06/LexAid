import type { ComponentType } from 'react';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import ChatPage from './pages/ChatPage';
import ConsultPage from './pages/ConsultPage';
import ResultsPage from './pages/ResultsPage';
import ConsultationRoomPage from './pages/ConsultationRoomPage';
import DashboardPage from './pages/DashboardPage';
import LawyerSetupPage from './pages/LawyerSetupPage';
import SlotManagerPage from './pages/SlotManagerPage';
import BookingPage from './pages/BookingPage';
import ClientAppointmentsPage from './pages/ClientAppointmentsPage';
import ClientDashboardPage from './pages/ClientDashboardPage';
import SubscribePage from './pages/SubscribePage';
import PaymentCheckoutPage from './pages/PaymentCheckoutPage';
import DocumentReviewPage from './pages/DocumentReviewPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';

export interface RouteConfig {
  name: string;
  path: string;
  component: ComponentType;
  visible?: boolean;
  public?: boolean;
}

export const routes: RouteConfig[] = [
  // Public
  { name: 'Home',                path: '/',                     component: LandingPage,            public: true  },
  { name: 'Login',               path: '/login',                component: LoginPage,              public: true  },
  { name: 'Ask Legal AI',        path: '/chat',                 component: ChatPage,               public: true  },
  { name: 'Get Help',            path: '/consult',              component: ConsultPage,            public: true  },
  { name: 'Lawyer Results',      path: '/consult/results',      component: ResultsPage,            public: true  },

  // Payment flows (public so Stripe can redirect back without auth guard issues)
  { name: 'Subscribe',           path: '/subscribe',            component: SubscribePage,          public: true  },
  { name: 'Payment Success',     path: '/payment-success',      component: PaymentSuccessPage,     public: true  },

  // Protected payment + client flows
  { name: 'Payment Checkout',    path: '/payment/checkout',     component: PaymentCheckoutPage,    public: false },
  { name: 'Document Review',     path: '/documents/review',     component: DocumentReviewPage,     public: false },

  // Booking flow (client)
  { name: 'Book Appointment',    path: '/book/:lawyerId',       component: BookingPage,            public: false },
  { name: 'Client Dashboard',    path: '/client/dashboard',     component: ClientDashboardPage,    public: false },
  { name: 'My Appointments',     path: '/my-appointments',      component: ClientAppointmentsPage, public: false },

  // Consultation room (new path + legacy path)
  { name: 'Consultation Room',   path: '/room/:roomId',         component: ConsultationRoomPage,   public: false },
  { name: 'Consultation Room',   path: '/consult/room/:roomId', component: ConsultationRoomPage,   public: false },

  // Lawyer-side
  { name: 'Lawyer Setup',        path: '/lawyer/setup',         component: LawyerSetupPage,        public: false },
  { name: 'Manage Slots',        path: '/lawyer/slots',         component: SlotManagerPage,        public: false },
  { name: 'Dashboard',           path: '/dashboard',            component: DashboardPage,          public: false },
];