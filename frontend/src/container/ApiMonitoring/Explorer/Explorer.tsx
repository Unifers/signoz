import { useEffect, useState } from 'react';
import * as Sentry from '@sentry/react';
import logEvent from 'api/common/logEvent';
import QuickFiltersLayout from 'components/QuickFilters/QuickFiltersLayout/QuickFiltersLayout';
import { useSignalFieldApis } from 'components/QuickFilters/hooks/useSignalFieldApis';
import { QuickFiltersSource } from 'components/QuickFilters/types';
import ErrorBoundaryFallback from 'pages/ErrorBoundaryFallback/ErrorBoundaryFallback';

import DomainList from './Domains/DomainList';

import './Explorer.styles.scss';

function Explorer(): JSX.Element {
	const [showQuickFilters, setShowQuickFilters] = useState(true);
	const quickFilterFieldApis = useSignalFieldApis();

	useEffect(() => {
		logEvent('API Monitoring: Landing page visited', {});
	}, []);

	return (
		<Sentry.ErrorBoundary fallback={<ErrorBoundaryFallback />}>
			<QuickFiltersLayout
				className="api-monitoring-explorer"
				showFilters={showQuickFilters}
				onToggleFilters={(): void => setShowQuickFilters((visible) => !visible)}
				quickFilterProps={{
					className: 'qf-api-monitoring',
					quickFilterSource: QuickFiltersSource.API_MONITORING,
					showQueryName: false,
					useFieldApis: quickFilterFieldApis,
				}}
			>
				<DomainList
					showQuickFilters={showQuickFilters}
					setShowQuickFilters={setShowQuickFilters}
				/>
			</QuickFiltersLayout>
		</Sentry.ErrorBoundary>
	);
}

export default Explorer;
