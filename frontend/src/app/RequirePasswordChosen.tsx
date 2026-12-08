import { Navigate, Outlet } from 'react-router-dom';
import { useMe } from '@modules/auth';

// An account that must still replace an admin-given password is sent to /change-password, also from a pasted link.
// The API refuses its other requests anyway (403 AUTH_PASSWORD_CHANGE_REQUIRED). No loading screen while /me loads:
// the pages below wait for /me themselves, and unmounting them on every refetch would make a failing /me load forever.
export function RequirePasswordChosen() {
	const me = useMe();
	if (me.data?.mustChangePassword) return <Navigate to="/change-password" replace />;
	return <Outlet />;
}
