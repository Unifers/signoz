import { rest, server } from 'mocks-server/server';
import { render, screen } from 'tests/test-utils';
import { DataTypes } from 'types/api/queryBuilder/queryAutocompleteResponse';

import { IQuickFiltersConfig, QuickFiltersSource } from '../../../../types';
import CheckboxFilterV2 from '../CheckboxFilterV2';
import {
	DEFAULT_FILTER,
	DEFAULT_USE_FIELD_APIS,
	mockFieldsValuesAPI,
	setupServer,
} from '../CheckboxFilterV2.testUtils';

setupServer();

const SERVICE_FILTER: IQuickFiltersConfig = {
	...DEFAULT_FILTER,
	title: 'Service Name',
	attributeKey: {
		key: 'service.name',
		dataType: DataTypes.String,
		type: 'resource',
	},
};

function mockAllowedServices(services: string[]): void {
	server.use(
		rest.get('http://localhost/api/v1/services/list', (_, res, ctx) =>
			res(ctx.status(200), ctx.json(services)),
		),
	);
}

describe('CheckboxFilterV2 - service allow-list', () => {
	it('shows only the services the user is allowed to access', async () => {
		mockAllowedServices(['checkout']);
		mockFieldsValuesAPI({ stringValues: ['checkout', 'payments'] });

		render(
			<CheckboxFilterV2
				filter={SERVICE_FILTER}
				quickFilterSource={QuickFiltersSource.TRACES_EXPLORER}
				useFieldApis={DEFAULT_USE_FIELD_APIS}
			/>,
		);

		await expect(
			screen.findByTestId('checkbox-value-row-checkout'),
		).resolves.toBeInTheDocument();
		expect(
			screen.queryByTestId('checkbox-value-row-payments'),
		).not.toBeInTheDocument();
	});

	it('leaves other attributes unfiltered', async () => {
		mockAllowedServices(['checkout']);
		mockFieldsValuesAPI({ stringValues: ['prod', 'staging'] });

		render(
			<CheckboxFilterV2
				filter={DEFAULT_FILTER}
				quickFilterSource={QuickFiltersSource.TRACES_EXPLORER}
				useFieldApis={DEFAULT_USE_FIELD_APIS}
			/>,
		);

		await expect(
			screen.findByTestId('checkbox-value-row-prod'),
		).resolves.toBeInTheDocument();
		expect(screen.getByTestId('checkbox-value-row-staging')).toBeInTheDocument();
	});
});
