import { PANEL_TYPES } from 'constants/queryBuilder';
import {
	GetMetricQueryRange,
	GetQueryResultsProps,
} from 'lib/dashboard/getQueryResults';
import { EQueryType } from 'types/common/dashboard';
import { DataSource, ReduceOperators } from 'types/common/queryBuilder';

export const LATENCY_OVER_TIME_WIDGET_ID = 'latency-over-time-widget';

export interface LatencyPercentiles {
	p50Latency: string;
	p90Latency: string;
	p95Latency: string;
	p99Latency: string;
	avgLatency: string;
	maxLatency: string;
	minLatency: string;
}

const PERCENTILE_QUERIES: {
	queryName: string;
	operator: string;
	field: keyof LatencyPercentiles;
}[] = [
	{ queryName: 'A', operator: 'p50', field: 'p50Latency' },
	{ queryName: 'B', operator: 'p90', field: 'p90Latency' },
	{ queryName: 'C', operator: 'p95', field: 'p95Latency' },
	{ queryName: 'D', operator: 'p99', field: 'p99Latency' },
	{ queryName: 'E', operator: 'avg', field: 'avgLatency' },
	{ queryName: 'F', operator: 'max', field: 'maxLatency' },
	{ queryName: 'G', operator: 'min', field: 'minLatency' },
];

export function buildLatencyPercentilesPayload(
	filterExpression: string,
	start: number,
	end: number,
): GetQueryResultsProps {
	return {
		selectedTime: 'GLOBAL_TIME',
		graphType: PANEL_TYPES.TABLE,
		query: {
			queryType: EQueryType.QUERY_BUILDER,
			builder: {
				queryData: PERCENTILE_QUERIES.map(({ queryName, operator }) => ({
					aggregations: [{ expression: `${operator}(duration_nano)` }],
					aggregateOperator: operator,
					dataSource: DataSource.TRACES,
					disabled: false,
					expression: queryName,
					filter: { expression: filterExpression },
					queryName,
					reduceTo: ReduceOperators.AVG,
					timeAggregation: operator,
				})),
				queryFormulas: [],
				queryTraceOperator: [],
			},
		},
		start,
		end,
	} as unknown as GetQueryResultsProps;
}

function nanosToMsDisplay(value: unknown): string {
	if (value === undefined || value === null || value === '' || value === 'n/a') {
		return '-';
	}
	return String(Math.round(Number(value) / 1000000));
}

export function formatLatencyPercentiles(
	response: Awaited<ReturnType<typeof GetMetricQueryRange>> | undefined,
): LatencyPercentiles | null {
	const rows = response?.payload?.data?.result?.[0]?.table?.rows;
	const row = rows?.[0]?.data as Record<string, unknown> | undefined;
	if (!row) {
		return null;
	}

	return PERCENTILE_QUERIES.reduce(
		(acc, { queryName, field }) => ({
			...acc,
			[field]: nanosToMsDisplay(row[queryName]),
		}),
		{} as LatencyPercentiles,
	);
}
