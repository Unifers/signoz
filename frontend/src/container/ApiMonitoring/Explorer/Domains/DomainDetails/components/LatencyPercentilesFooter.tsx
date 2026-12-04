import { Card, Spin } from 'antd';
import DateTimeSelectionV2 from 'container/TopNav/DateTimeSelectionV2';

import { useLatencyPercentiles } from '../hooks/useLatencyPercentiles';
import { LatencyPercentiles } from '../latencyPercentiles';

import styles from './LatencyPercentilesFooter.module.scss';

const PERCENTILE_ROWS: {
	field: keyof LatencyPercentiles;
	label: string;
	color: string;
}[][] = [
	[
		{ field: 'p50Latency', label: 'P50', color: '#52c41a' },
		{ field: 'p90Latency', label: 'P90', color: '#1890ff' },
		{ field: 'p95Latency', label: 'P95', color: '#fa8c16' },
		{ field: 'p99Latency', label: 'P99', color: '#f5222d' },
	],
	[
		{ field: 'avgLatency', label: 'Avg', color: '#722ed1' },
		{ field: 'maxLatency', label: 'Max', color: '#eb2f96' },
		{ field: 'minLatency', label: 'Min', color: '#13c2c2' },
	],
];

interface LatencyPercentilesFooterProps {
	filterExpression: string;
	timeRange: { startTime: number; endTime: number };
	/** Shown until the footer's own query returns, from the drawer's metrics. */
	fallback: Partial<Record<keyof LatencyPercentiles, string | number>> | null;
}

function LatencyPercentilesFooter({
	filterExpression,
	timeRange,
	fallback,
}: LatencyPercentilesFooterProps): JSX.Element {
	const {
		percentiles,
		isFetching,
		timeRange: selectedTimeRange,
		selectedInterval,
		onTimeChange,
	} = useLatencyPercentiles({ filterExpression, timeRange });

	const values = percentiles ?? fallback;

	return (
		<Card
			bordered
			title="Latency Percentiles"
			data-testid="latency-percentiles-footer"
			extra={
				<div className={styles.extra}>
					{isFetching && <Spin size="small" />}
					<DateTimeSelectionV2
						showAutoRefresh={false}
						showRefreshText={false}
						onTimeChange={onTimeChange}
						defaultRelativeTime="5m"
						isModalTimeSelection
						modalSelectedInterval={selectedInterval}
						modalInitialStartTime={selectedTimeRange.startTime * 1000}
						modalInitialEndTime={selectedTimeRange.endTime * 1000}
					/>
				</div>
			}
		>
			<div className={styles.rows}>
				{PERCENTILE_ROWS.map((row) => (
					<div className={styles.row} key={row[0].field}>
						{row.map(({ field, label, color }) => {
							const value = values?.[field];
							return (
								<div className={styles.item} key={field}>
									<span className={styles.dot} style={{ background: color }} />
									<span className={styles.label}>{label}:</span>
									<span className={styles.value} data-testid={`latency-${field}`}>
										{value !== undefined && value !== '-' ? `${value} ms` : '-'}
									</span>
								</div>
							);
						})}
					</div>
				))}
			</div>
		</Card>
	);
}

export default LatencyPercentilesFooter;
