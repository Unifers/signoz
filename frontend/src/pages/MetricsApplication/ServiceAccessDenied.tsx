import { CircleAlert } from '@signozhq/icons';
import { Button } from '@signozhq/ui/button';
import ROUTES from 'constants/routes';
import { useAppNavigate } from 'lib/router/useAppNavigate';

import styles from './MetricsApplication.module.scss';

function ServiceAccessDenied({
	serviceName,
}: {
	serviceName: string;
}): JSX.Element {
	const navigate = useAppNavigate();
	return (
		<div className={styles.forbidden} data-testid="service-access-denied-banner">
			<CircleAlert size={32} className={styles.icon} />
			<h2 className={styles.title}>
				{`You don't have access to "${serviceName}"`}
			</h2>
			<p className={styles.body}>
				This service is outside your assigned projects. Contact your admin to
				request access.
			</p>
			<div className={styles.actions}>
				<Button
					size="md"
					variant="solid"
					color="primary"
					onClick={(): void => navigate(ROUTES.APPLICATION)}
					testId="service-access-denied-back-button"
				>
					Back to services
				</Button>
			</div>
		</div>
	);
}

export default ServiceAccessDenied;
