import { useCallback, useEffect, useMemo } from 'react';
import { useQuery, UseQueryResult } from 'react-query';
import { REACT_QUERY_KEY } from 'constants/reactQueryKeys';
import { useApiMonitoringParams } from 'container/ApiMonitoring/queryParams';
import {
	CustomTimeType,
	Time,
} from 'container/TopNav/DateTimeSelectionV2/types';
import {
	GetMetricQueryRange,
	GetQueryResultsProps,
} from 'lib/dashboard/getQueryResults';
import GetMinMax from 'lib/getMinMax';
import { useAppLocation } from 'lib/router/useAppLocation';

import {
	buildLatencyPercentilesPayload,
	formatLatencyPercentiles,
	LATENCY_OVER_TIME_WIDGET_ID,
	LatencyPercentiles,
} from '../latencyPercentiles';

const NANOS_PER_SECOND = 1000000000;

interface UseLatencyPercentilesParams {
	filterExpression: string;
	timeRange: { startTime: number; endTime: number };
}

interface UseLatencyPercentilesResult {
	percentiles: LatencyPercentiles | null;
	isFetching: boolean;
	timeRange: { startTime: number; endTime: number };
	selectedInterval: Time;
	onTimeChange: (
		interval: Time | CustomTimeType,
		dateTimeRange?: [number, number],
	) => void;
}

/**
 * Latency percentiles for the expanded latency-over-time chart, with a time
 * range of their own that resets when the chart closes.
 */
export function useLatencyPercentiles({
	filterExpression,
	timeRange,
}: UseLatencyPercentilesParams): UseLatencyPercentilesResult {
	const [params, setParams] = useApiMonitoringParams();
	const { search } = useAppLocation();

	const isExpanded = useMemo(
		() =>
			new URLSearchParams(search).get('expandedWidgetId') ===
			LATENCY_OVER_TIME_WIDGET_ID,
		[search],
	);

	const selectedTimeRange = params.modalSelectedTimeRange ?? timeRange;

	const payload: GetQueryResultsProps = useMemo(
		() =>
			buildLatencyPercentilesPayload(
				filterExpression,
				selectedTimeRange.startTime,
				selectedTimeRange.endTime,
			),
		[filterExpression, selectedTimeRange.startTime, selectedTimeRange.endTime],
	);

	const query: UseQueryResult<Awaited<ReturnType<typeof GetMetricQueryRange>>> =
		useQuery(
			[REACT_QUERY_KEY.GET_ENDPOINT_METRICS_DATA, 'latency-percentiles', payload],
			() => GetMetricQueryRange(payload),
			{ enabled: isExpanded, keepPreviousData: true },
		);

	const percentiles = useMemo(
		() =>
			query.isError || query.isRefetching
				? null
				: formatLatencyPercentiles(query.data),
		[query.data, query.isError, query.isRefetching],
	);

	const onTimeChange = useCallback(
		(interval: Time | CustomTimeType, dateTimeRange?: [number, number]): void => {
			if (interval === 'custom' && dateTimeRange) {
				setParams({
					modalSelectedTimeInterval: interval,
					modalSelectedTimeRange: {
						startTime: Math.floor(dateTimeRange[0] / 1000),
						endTime: Math.floor(dateTimeRange[1] / 1000),
					},
				});
				return;
			}

			const { maxTime, minTime } = GetMinMax(interval);
			setParams({
				modalSelectedTimeInterval: interval,
				modalSelectedTimeRange: {
					startTime: Math.floor(minTime / NANOS_PER_SECOND),
					endTime: Math.floor(maxTime / NANOS_PER_SECOND),
				},
			});
		},
		[setParams],
	);

	useEffect(() => {
		if (!isExpanded) {
			setParams({
				modalSelectedTimeRange: undefined,
				modalSelectedTimeInterval: undefined,
			});
		}
	}, [isExpanded, setParams]);

	return {
		percentiles,
		isFetching: query.isFetching,
		timeRange: selectedTimeRange,
		selectedInterval:
			(params.modalSelectedTimeInterval as Time) ||
			(params.selectedInterval as Time) ||
			'5m',
		onTimeChange,
	};
}
