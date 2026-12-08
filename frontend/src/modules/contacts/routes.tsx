import type { RouteObject } from 'react-router-dom';
import { AddContactPage } from './pages/AddContactPage';
import { ContactsPage } from './pages/ContactsPage';

// Every page needs contacts.manage_own (app/routes.tsx).
export const contactsRoutes: RouteObject[] = [
	{ path: 'contacts', element: <ContactsPage /> },
	{ path: 'contacts/add', element: <AddContactPage /> },
];
