import ROUTES from 'constants/routes';
import { getCurrentLocation } from 'lib/router/navigation';
import {
	getAppContextMock,
	render,
	screen,
	userEvent,
	waitFor,
} from 'tests/test-utils';
import { IUser } from 'providers/App/types';
import { USER_ROLES } from 'types/roles';

import MetricsApplication from './MetricsApplication';

// The page reads the URL's :servicename param and then renders tabs only
// when the user is allowed to access that service. We mock the supporting
// hooks/components so the test isolates the access-check decision.

const mockUseServicesList = jest.fn();

jest.mock('hooks/useServicesList', () => ({
	useServicesList: (): unknown => mockUseServicesList(),
}));

jest.mock('pages/MetricsApplication/useMetricsApplicationTabKey', () => ({
	__esModule: true,
	default: (): string => 'OVER_METRICS',
}));

jest.mock('container/ResourceAttributesFilter', () => ({
	__esModule: true,
	default: (): null => null,
}));

jest.mock('pages/MetricsApplication/ApDex/ApDexApplication', () => ({
	__esModule: true,
	default: (): null => null,
}));

jest.mock('container/MetricsApplication/Tabs/Overview', () => ({
	__esModule: true,
	default: (): JSX.Element => <div data-testid="tab-overview" />,
}));

jest.mock('container/MetricsApplication/Tabs/DBCall', () => ({
	__esModule: true,
	default: (): JSX.Element => <div data-testid="tab-dbcall" />,
}));

jest.mock('container/MetricsApplication/Tabs/External', () => ({
	__esModule: true,
	default: (): JSX.Element => <div data-testid="tab-external" />,
}));

function renderWithUserRoles(userRoles: IUser['userRoles']): void {
	const { user } = getAppContextMock(USER_ROLES.VIEWER);
	render(<MetricsApplication />, undefined, {
		initialRoute: '/services/Arka',
		routePath: ROUTES.SERVICE_METRICS,
		appContextOverrides: { user: { ...user, userRoles } },
	});
}

describe('MetricsApplication - service access check', () => {
	it('renders the tabs when the user is allowed to access the service', () => {
		mockUseServicesList.mockReturnValue({
			data: ['traky-api', 'Arka'],
			isLoading: false,
		});

		render(<MetricsApplication />, undefined, {
			initialRoute: '/services/Arka',
			routePath: ROUTES.SERVICE_METRICS,
		});

		expect(screen.queryByTestId('service-access-denied-banner')).toBeNull();
		expect(screen.getByTestId('tab-overview')).toBeInTheDocument();
	});

	it('renders a forbidden state when the service is not in the allowed list', async () => {
		mockUseServicesList.mockReturnValue({
			data: ['traky-api'],
			isLoading: false,
		});

		render(<MetricsApplication />, undefined, {
			initialRoute: '/services/Arka',
			routePath: ROUTES.SERVICE_METRICS,
		});

		await waitFor(() => {
			expect(
				screen.getByTestId('service-access-denied-banner'),
			).toBeInTheDocument();
		});

		expect(
			screen.getByText('You don\'t have access to "Arka"'),
		).toBeInTheDocument();
		expect(screen.queryByTestId('tab-overview')).toBeNull();
	});

	it('navigates back to /services when the back button is clicked', async () => {
		mockUseServicesList.mockReturnValue({
			data: ['traky-api'],
			isLoading: false,
		});

		render(<MetricsApplication />, undefined, {
			initialRoute: '/services/Arka',
			routePath: ROUTES.SERVICE_METRICS,
		});

		const backButton = await screen.findByTestId(
			'service-access-denied-back-button',
		);
		await userEvent.setup().click(backButton);

		await waitFor(() => {
			expect(getCurrentLocation().pathname).toBe(ROUTES.APPLICATION);
		});
	});

	it('renders a loading skeleton while the allowed services are being fetched', () => {
		mockUseServicesList.mockReturnValue({
			data: undefined,
			isLoading: true,
		});

		render(<MetricsApplication />, undefined, {
			initialRoute: '/services/Arka',
			routePath: ROUTES.SERVICE_METRICS,
		});

		expect(screen.getByTestId('metrics-application-loading')).toBeInTheDocument();
		expect(screen.queryByTestId('service-access-denied-banner')).toBeNull();
		expect(screen.queryByTestId('tab-overview')).toBeNull();
	});

	it('does not deny access when the services list fails to load (fail-open)', () => {
		// Simulates a transient backend error: the hook returns no data and
		// isLoading is false. We must NOT false-positive 403 in this case.
		mockUseServicesList.mockReturnValue({
			data: undefined,
			isLoading: false,
			error: new Error('network down'),
		});

		render(<MetricsApplication />, undefined, {
			initialRoute: '/services/Arka',
			routePath: ROUTES.SERVICE_METRICS,
		});

		expect(screen.queryByTestId('service-access-denied-banner')).toBeNull();
		expect(screen.getByTestId('tab-overview')).toBeInTheDocument();
	});

	describe('External APIs tab access control', () => {
		beforeEach(() => {
			mockUseServicesList.mockReturnValue({
				data: ['Arka'],
				isLoading: false,
			});
		});

		it('renders External tab when user has a managed role', () => {
			renderWithUserRoles([
				{
					role: {
						type: 'managed',
						name: 'Viewer',
					},
				},
			] as IUser['userRoles']);

			expect(screen.getByText('External Metrics')).toBeInTheDocument();
		});

		it('renders External tab when custom role has read access for the service', () => {
			renderWithUserRoles([
				{
					role: {
						type: 'custom',
						name: 'CustomRole',
						description:
							'Desc [signoz_metadata:{"projectPermissions":[{"project":"Arka","externalApi":"read"}]}]',
					},
				},
			] as IUser['userRoles']);

			expect(screen.getByText('External Metrics')).toBeInTheDocument();
		});

		it('renders External tab when custom role has read access for All Services', () => {
			renderWithUserRoles([
				{
					role: {
						type: 'custom',
						name: 'CustomRole',
						description:
							'Desc [signoz_metadata:{"projectPermissions":[{"project":"All Services","externalApi":"read"}]}]',
					},
				},
			] as IUser['userRoles']);

			expect(screen.getByText('External Metrics')).toBeInTheDocument();
		});

		it('hides External tab when custom role has externalApi: none for the service', () => {
			renderWithUserRoles([
				{
					role: {
						type: 'custom',
						name: 'CustomRole',
						description:
							'Desc [signoz_metadata:{"projectPermissions":[{"project":"Arka","externalApi":"none"}]}]',
					},
				},
			] as IUser['userRoles']);

			expect(screen.queryByText('External Metrics')).toBeNull();
		});
	});
});
