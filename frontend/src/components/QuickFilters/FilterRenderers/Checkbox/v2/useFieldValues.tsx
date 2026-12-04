import { useMemo } from 'react';
import { FieldValuesConfig } from 'api/querySuggestions/types';
import {
	QUICK_FILTER_SOURCE_TO_SIGNAL,
	QUICK_FILTER_SOURCE_TO_SOURCE,
} from 'components/QuickFilters/constants';
import {
	IQuickFiltersConfig,
	QuickFiltersSource,
} from 'components/QuickFilters/types';
import { useFieldValuesSuggestion } from 'hooks/querySuggestions/useFieldValuesSuggestion';
import { useServicesList } from 'hooks/useServicesList';
import { BuilderQueryType } from 'types/api/v5/queryRange';

import { isKeyMatch } from '../utils';

interface UseFieldValuesProps {
	filter: IQuickFiltersConfig;
	searchText: string;
	existingQuery?: string;
	metricNamespace?: string;
	quickFilterSource: QuickFiltersSource;
	startUnixMilli?: number;
	endUnixMilli?: number;
	enabled: boolean;
}

interface UseFieldValuesReturn {
	relatedValues: string[];
	allValues: string[];
	isLoading: boolean;
	isFetching: boolean;
}

export function useFieldValues({
	filter,
	searchText,
	existingQuery,
	metricNamespace,
	quickFilterSource,
	startUnixMilli,
	endUnixMilli,
	enabled,
}: UseFieldValuesProps): UseFieldValuesReturn {
	const isAIObservability =
		quickFilterSource === QuickFiltersSource.AI_OBSERVABILITY;

	const builderQueryType: BuilderQueryType | undefined = isAIObservability
		? 'builder_ai_query'
		: undefined;

	// The AI values endpoint is already gen_ai-scoped: no signal, no source.
	const fieldValuesConfig: FieldValuesConfig = isAIObservability
		? {
				name: filter.attributeKey.key,
				searchText,
				existingQuery,
				startUnixMilli,
				endUnixMilli,
			}
		: {
				signal: QUICK_FILTER_SOURCE_TO_SIGNAL[quickFilterSource],
				name: filter.attributeKey.key,
				searchText,
				existingQuery,
				metricNamespace,
				source: QUICK_FILTER_SOURCE_TO_SOURCE[quickFilterSource],
				startUnixMilli,
				// This field does not affect the backend but I wanted to keep it here
				// in case we add the support in the future
				endUnixMilli,
			};

	const {
		data: values,
		isLoading,
		isFetching,
	} = useFieldValuesSuggestion(fieldValuesConfig, builderQueryType, { enabled });

	// The values endpoint returns every service in the org's data. For service.name,
	// keep only the services the caller's role allows (the role-aware services
	// list), and show nothing until that list loads so restricted users never see
	// services they cannot access.
	const isServiceNameFilter = isKeyMatch(
		filter.attributeKey.key,
		'service.name',
	);
	const { data: allowedServices, isLoading: isLoadingAllowedServices } =
		useServicesList();
	const allowedServiceSet = useMemo(
		() => (isServiceNameFilter ? new Set(allowedServices ?? []) : null),
		[isServiceNameFilter, allowedServices],
	);
	const keepAllowed = useMemo(
		() =>
			(list: string[]): string[] =>
				allowedServiceSet
					? list.filter((value) => allowedServiceSet.has(value))
					: list,
		[allowedServiceSet],
	);

	const relatedValues: string[] = useMemo(() => {
		if (!values) {
			return [];
		}

		return keepAllowed(
			values.relatedValues?.filter(
				(value): value is string =>
					value !== null && value !== undefined && value !== '',
			) || [],
		);
	}, [values, keepAllowed]);

	const allValues: string[] = useMemo(() => {
		if (!values) {
			return [];
		}

		const stringValues =
			values.stringValues?.filter(
				(value): value is string =>
					value !== null && value !== undefined && value !== '',
			) || [];
		const numberValues =
			values.numberValues
				?.filter((value): value is number => value !== null && value !== undefined)
				.map((value) => value.toString()) || [];
		const boolValues =
			values.boolValues
				?.filter((value): value is boolean => value !== null && value !== undefined)
				.map((value) => value.toString()) || [];

		return keepAllowed([...stringValues, ...numberValues, ...boolValues]);
	}, [values, keepAllowed]);

	return {
		relatedValues,
		allValues,
		isLoading: isLoading || (isServiceNameFilter && isLoadingAllowedServices),
		isFetching,
	};
}
