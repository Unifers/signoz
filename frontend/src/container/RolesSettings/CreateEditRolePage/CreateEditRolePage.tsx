import { useCallback, useState } from 'react';
import {
	ArrowLeft,
	SolidAlertTriangle,
	Plus,
	Trash2,
	RefreshCw,
} from '@signozhq/icons';
import { useAppLocation } from 'lib/router/useAppLocation';
import { useAppNavigate } from 'lib/router/useAppNavigate';
import { matchRoute } from 'lib/router/matchRoute';
import { Button } from '@signozhq/ui/button';
import { AlertDialog } from '@signozhq/ui/alert-dialog';
import { Input } from '@signozhq/ui/input';
import { Switch } from '@signozhq/ui/switch';
import { Typography } from '@signozhq/ui/typography';
import { RadioGroup } from '@signozhq/ui/radio-group';
import { Skeleton, Select, Input as AntdInput } from 'antd';
import ErrorInPlace from 'components/ErrorInPlace/ErrorInPlace';
import ROUTES from 'constants/routes';
import { useRolesFeatureGate } from 'hooks/useRolesFeatureGate';
import useUrlQuery from 'hooks/useUrlQuery';
import AuthZButton from 'lib/authz/components/AuthZButton/AuthZButton';
import { withAuthZPage } from 'lib/authz/components/withAuthZ/withAuthZPage';
import { RouterContext } from 'lib/authz/components/withAuthZ/withAuthZ';
import {
	buildRoleReadPermission,
	buildRoleUpdatePermission,
	RoleCreatePermission,
} from 'lib/authz/hooks/useAuthZ/permissions/role.permissions';
import APIError from 'types/api/error';

import PermissionEditor from './components/PermissionEditor';
import { useCreateEditRolePageActions } from './useCreateEditRolePageActions';
import { useNavigationBlocker } from 'hooks/useNavigationBlocker';
import type { ProjectPermissionRecord } from '../projectPermissionsHelper';
import { useServicesList } from 'hooks/useServicesList';

import styles from './CreateEditRolePage.module.scss';
import { BrandedPermission } from 'lib/authz/hooks/useAuthZ/types';
import { AuthZGuardContent } from 'lib/authz/components/AuthZGuard/AuthZGuardContent';

function authzCheckFn(
	_props: object,
	router: RouterContext,
): BrandedPermission[] {
	const match = router.matchPath<{ roleId: string }>(ROUTES.ROLE_DETAILS);
	const roleId = match?.roleId ?? 'new';
	const isCreateMode = roleId === 'new';

	if (isCreateMode) {
		return [RoleCreatePermission];
	}
	return [];
}

function CreateEditRolePageContent(): JSX.Element {
	const navigate = useAppNavigate();
	const { pathname } = useAppLocation();
	const urlQuery = useUrlQuery();
	const match = matchRoute<'roleId'>(pathname, ROUTES.ROLE_DETAILS);
	const roleId = match?.params?.roleId ?? 'new';
	const roleName = urlQuery.get('name') ?? '';
	const [hasJsonError, setHasJsonError] = useState(false);
	const { isRolesEnabled, isLoading: isFeatureGateLoading } =
		useRolesFeatureGate();

	const {
		formData,
		editorMode,
		setEditorMode,
		resources,
		setResources,
		projectPermissions,
		setProjectPermissions,
		isLoading,
		isSaving,
		hasUnsavedChanges,
		handleSave,
		handleCancel,
		handleFormChange,
		saveError,
		validationErrors,
		isCreateMode,
		loadError,
	} = useCreateEditRolePageActions(roleId, roleName);

	const { isBlocked, confirmNavigation, cancelNavigation, allowNextNavigation } =
		useNavigationBlocker(hasUnsavedChanges);

	const handleSaveAndNavigate = useCallback(async (): Promise<void> => {
		if (hasJsonError) {
			return;
		}

		const success = await handleSave();
		if (success) {
			allowNextNavigation();
			if (isCreateMode) {
				navigate(ROUTES.ROLES_SETTINGS);
			} else {
				const viewUrl = `${ROUTES.ROLE_DETAILS.replace(':roleId', roleId)}?name=${encodeURIComponent(roleName)}`;
				navigate(viewUrl);
			}
		}
	}, [
		handleSave,
		allowNextNavigation,
		navigate,
		hasJsonError,
		isCreateMode,
		roleId,
		roleName,
	]);

	const {
		data: fetchedServices,
		refetch: refetchServices,
		isFetching: isFetchingServices,
	} = useServicesList();
	const allProjectsInRole = projectPermissions
		.map((p) => p.project)
		.filter(Boolean);
	const availableServices = Array.from(
		new Set(['All Services', ...allProjectsInRole, ...(fetchedServices || [])]),
	);

	const addServicePermission = useCallback((): void => {
		setProjectPermissions((prev) => [
			...prev,
			{
				project: availableServices[0],
				apm: 'none',
				traces: 'none',
				logs: 'none',
				alerts: 'none',
				externalApi: 'none',
				logScope: { type: 'all' },
			},
		]);
	}, [setProjectPermissions, availableServices]);

	const updateServicePermission = useCallback(
		(index: number, updated: Partial<ProjectPermissionRecord>): void => {
			setProjectPermissions((prev) => {
				const next = [...prev];
				next[index] = { ...next[index], ...updated };
				return next;
			});
		},
		[setProjectPermissions],
	);

	const removeServicePermission = useCallback(
		(index: number): void => {
			setProjectPermissions((prev) => prev.filter((_, i) => i !== index));
		},
		[setProjectPermissions],
	);

	if (!isRolesEnabled && !isFeatureGateLoading) {
		return (
			<div
				className={styles.createEditRolePage}
				data-testid="create-edit-role-page"
			>
				<div className={styles.createEditRolePageHeader}>
					<div className={styles.createEditRolePageHeaderLeft}>
						<Button
							size="md"
							variant="ghost"
							color="secondary"
							onClick={handleCancel}
							testId="cancel-button"
							icon
							aria-label="Back"
						>
							<ArrowLeft size={16} />
						</Button>
						<Typography
							variant="label"
							size="large"
							weight="bold"
							color="inherit"
							as="h3"
							marginY={4}
							textOverflow="wrap"
						>
							{isCreateMode ? 'Create Role' : 'Edit Role'}
						</Typography>
					</div>
				</div>

				<ErrorInPlace
					error={
						new APIError({
							httpStatusCode: 403,
							error: {
								code: 'FEATURE_DISABLED',
								message:
									'Custom roles feature is not available. Please check your license or feature configuration.',
								url: '',
								errors: [],
							},
						})
					}
					data-testid="feature-gate-error-banner"
				/>
			</div>
		);
	}

	if (isFeatureGateLoading) {
		return (
			<div className={styles.createEditRolePage}>
				<Skeleton active paragraph={{ rows: 8 }} />
			</div>
		);
	}

	const title = isCreateMode
		? 'Create Role'
		: `Role - ${
				formData.name || (isLoading ? 'Loading role...' : 'Failed to load role')
			}`;

	const canCheckRolePermissions = !isCreateMode && !!roleName;

	const saveChecks = isCreateMode
		? [RoleCreatePermission]
		: [buildRoleReadPermission(roleName), buildRoleUpdatePermission(roleName)];
	const isSaveCheckEnabled = isCreateMode || canCheckRolePermissions;

	return (
		<div
			className={styles.createEditRolePage}
			data-testid="create-edit-role-page"
		>
			<div className={styles.createEditRolePageHeader}>
				<div className={styles.createEditRolePageHeaderLeft}>
					<Button
						size="md"
						variant="ghost"
						color="secondary"
						onClick={handleCancel}
						disabled={isSaving}
						disabledTooltip="Wait for the save to finish"
						testId="cancel-button"
						icon
						aria-label="Back"
					>
						<ArrowLeft size={16} />
					</Button>
					<Typography
						variant="label"
						size="large"
						weight="bold"
						color="inherit"
						as="h3"
						marginY={4}
						textOverflow="wrap"
					>
						{title}
					</Typography>
				</div>

				<div className={styles.createEditRolePageActions}>
					{hasUnsavedChanges && (
						<div className={styles.unsavedIndicator}>
							<span className={styles.unsavedDot} />
							<Typography
								variant="paragraph"
								size="base"
								weight="regular"
								color="primary"
								as="span"
								textOverflow="wrap"
							>
								Unsaved changes
							</Typography>
						</div>
					)}
					<AuthZButton
						size="md"
						checks={saveChecks}
						authZEnabled={isSaveCheckEnabled}
						variant="solid"
						color="primary"
						onClick={handleSaveAndNavigate}
						loading={isSaving}
						disabled={!hasUnsavedChanges || hasJsonError}
						data-testid="save-button"
					>
						{isCreateMode ? 'Create role' : 'Save changes'}
					</AuthZButton>
				</div>
			</div>

			<AuthZGuardContent
				checks={canCheckRolePermissions ? [buildRoleReadPermission(roleName)] : []}
				fallbackOnLoading={
					<div
						className={styles.createEditRolePage}
						data-testid="role-editor-loading"
					>
						<Skeleton active paragraph={{ rows: 8 }} />
					</div>
				}
			>
				<>
					{isLoading && (
						<div
							className={styles.createEditRolePage}
							data-testid="role-editor-loading"
						>
							<Skeleton active paragraph={{ rows: 8 }} />
						</div>
					)}

					{loadError && (
						<ErrorInPlace
							error={loadError}
							height="auto"
							data-testid="role-load-error-banner"
							padding={0}
							bordered={true}
							className={styles.errorInPlaceContainer}
						/>
					)}

					{saveError && (
						<ErrorInPlace
							error={saveError}
							height="auto"
							data-testid="save-error-banner"
							padding={0}
							bordered={true}
							className={styles.errorInPlaceContainer}
						/>
					)}

					<div className={styles.createEditRolePageContent}>
						<div className={styles.createEditRolePageForm}>
							<div className={styles.formRow}>
								{isCreateMode ? (
									<div className={styles.formField}>
										<label htmlFor="role-name" className={styles.formLabel}>
											Name
										</label>
										<Input
											id="role-name"
											value={formData.name}
											onChange={(e): void => handleFormChange('name', e.target.value)}
											placeholder="my-custom-role"
											testId="role-name-input"
										/>
									</div>
								) : null}
								<div className={styles.formField}>
									<label htmlFor="role-description" className={styles.formLabel}>
										Description
									</label>
									<Input
										id="role-description"
										value={formData.description}
										onChange={(e): void =>
											handleFormChange('description', e.target.value)
										}
										placeholder="Custom role for the support team"
										testId="role-description-input"
									/>
								</div>
							</div>
						</div>

						<div className={styles.createEditRolePageDivider} />

						<div className={styles.projectSection}>
							<div className={styles.projectSectionHeader}>
								<div>
									<Typography
										variant="label"
										size="large"
										weight="bold"
										color="inherit"
										as="h4"
										textOverflow="wrap"
									>
										Service-Scoped Access Controls
									</Typography>
									<Typography
										variant="paragraph"
										size="small"
										weight="regular"
										color="secondary"
										as="p"
										textOverflow="wrap"
									>
										Configure service-specific APM, Traces, Logs, and Alerts permissions
										for this role.
									</Typography>
								</div>
								<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
									<Button
										size="md"
										variant="outlined"
										color="secondary"
										onClick={(): void => {
											void refetchServices();
										}}
										loading={isFetchingServices}
										prefix={<RefreshCw size={14} />}
										testId="refresh-services-button"
									>
										{isFetchingServices ? 'Refreshing...' : 'Refresh Services'}
									</Button>
									<Button
										size="md"
										variant="outlined"
										color="secondary"
										onClick={addServicePermission}
										prefix={<Plus size={14} />}
										testId="add-project-permission-button"
									>
										Add Service Scope
									</Button>
								</div>
							</div>

							{projectPermissions.length === 0 ? (
								<div
									style={{
										color: '#8c9ba5',
										fontSize: '13px',
										textAlign: 'center',
										padding: '24px 0',
									}}
								>
									No service-scoped permissions defined. This role will have standard
									workspace-wide access.
								</div>
							) : (
								<div className={styles.projectRowList}>
									{projectPermissions.length > 0 && (
										<div className={styles.projectGridHeader}>
											<div>Service Name</div>
											<div>Access Controls</div>
											<div />
										</div>
									)}
									{projectPermissions.map((item, index) => (
										<div key={index} className={styles.projectRow}>
											<div className={styles.projectRowGrid}>
												<div className={styles.projectCell}>
													<span className={styles.projectCellLabel}>Service Name</span>
													<Select
														showSearch
														value={item.project}
														onChange={(val): void =>
															updateServicePermission(index, { project: val })
														}
														filterOption={(input, option): boolean =>
															String(option?.children || '')
																.toLowerCase()
																.includes(input.toLowerCase())
														}
														style={{ width: '100%', minWidth: '100px' }}
													>
														{availableServices.map((proj) => (
															<Select.Option key={proj} value={proj}>
																{proj}
															</Select.Option>
														))}
													</Select>
												</div>

												<div className={styles.permissionsCol}>
													<div
														className={styles.permissionsRow}
														style={{ marginBottom: '10px', marginLeft: '20px' }}
													>
														<div className={styles.permissionField}>
															<span className={styles.permissionLabel}>APM</span>
															<Select
																value={item.apm}
																onChange={(val): void =>
																	updateServicePermission(index, { apm: val })
																}
																style={{ width: '160px' }}
															>
																<Select.Option value="none">None</Select.Option>
																<Select.Option value="read">Read</Select.Option>
																<Select.Option value="write">Read & Write</Select.Option>
															</Select>
														</div>

														<div className={styles.permissionField}>
															<span className={styles.permissionLabel}>Traces</span>
															<Select
																value={item.traces}
																onChange={(val): void =>
																	updateServicePermission(index, { traces: val })
																}
																style={{ width: '160px' }}
															>
																<Select.Option value="none">None</Select.Option>
																<Select.Option value="read">Read</Select.Option>
																<Select.Option value="write">Read & Write</Select.Option>
															</Select>
														</div>
													</div>

													<div
														className={styles.permissionsRow}
														style={{ marginLeft: '20px' }}
													>
														<div className={styles.permissionField}>
															<span className={styles.permissionLabel}>Alerts</span>
															<Select
																value={item.alerts || 'none'}
																onChange={(val): void =>
																	updateServicePermission(index, { alerts: val })
																}
																style={{ width: '160px' }}
															>
																<Select.Option value="none">None</Select.Option>
																<Select.Option value="read">Read</Select.Option>
																<Select.Option value="write">Read & Write</Select.Option>
															</Select>
														</div>

														<div className={styles.permissionField}>
															<span>External APIs</span>
															<Switch
																color="primary"
																textPlacement="right"
																value={item.externalApi === 'read'}
																onChange={(checked): void =>
																	updateServicePermission(index, {
																		externalApi: checked ? 'read' : 'none',
																	})
																}
															/>
														</div>

														<div className={styles.permissionField}>
															<span>Logs</span>
															<Switch
																color="primary"
																textPlacement="right"
																value={item.logs === 'read'}
																onChange={(checked): void => {
																	updateServicePermission(index, {
																		logs: checked ? 'read' : 'none',
																		logScope: checked
																			? item.logScope || { type: 'all' }
																			: undefined,
																	});
																}}
															/>
														</div>
													</div>
												</div>

												<div className={styles.deleteCell}>
													<Button
														size="md"
														variant="link"
														color="danger"
														icon
														aria-label="Remove Service Scope"
														onClick={(): void => removeServicePermission(index)}
														testId={`remove-service-scope-${index}`}
													>
														<Trash2 size={14} />
													</Button>
												</div>
											</div>

											{item.logs === 'read' && (
												<div className={styles.logScopeSection}>
													<span className={styles.logScopeLabel}>Log Scope:</span>
													<RadioGroup
														color="primary"
														items={[
															{ label: 'All Log Types', value: 'all' },
															{ label: 'Specific Log Type', value: 'specific' },
														]}
														value={item.logScope?.type || 'all'}
														onChange={(value): void => {
															const scopeType = value as 'all' | 'specific';
															updateServicePermission(index, {
																logScope: {
																	type: scopeType,
																	value:
																		scopeType === 'specific'
																			? item.logScope?.value || ''
																			: undefined,
																},
															});
														}}
													/>

													{item.logScope?.type === 'specific' && (
														<div className={styles.logScopeInputWrapper}>
															<AntdInput
																placeholder="e.g. nginx-access, application-json"
																value={item.logScope.value || ''}
																onChange={(e): void =>
																	updateServicePermission(index, {
																		logScope: { type: 'specific', value: e.target.value },
																	})
																}
																style={{ width: '250px' }}
															/>
														</div>
													)}
												</div>
											)}
										</div>
									))}
								</div>
							)}
						</div>

						<div className={styles.createEditRolePageDivider} />

						<PermissionEditor
							resources={resources}
							mode={editorMode}
							onModeChange={setEditorMode}
							onResourceChange={setResources}
							onJsonValidityChange={setHasJsonError}
							isLoading={isLoading}
							validationErrors={validationErrors}
						/>
					</div>
				</>
			</AuthZGuardContent>

			<AlertDialog
				open={isBlocked}
				title="Discard unsaved changes?"
				titleIcon={<SolidAlertTriangle size={14} color="#fdd600" />}
				confirmText="Discard"
				color="danger"
				cancelText="Keep editing"
				onConfirm={confirmNavigation}
				onCancel={cancelNavigation}
				testId="discard-changes-dialog"
			>
				<Typography
					variant="paragraph"
					size="base"
					weight="regular"
					color="inherit"
					as="span"
					textOverflow="wrap"
				>
					{isCreateMode
						? 'This new role will not be created.'
						: 'Your unsaved changes will be lost.'}
				</Typography>
			</AlertDialog>
		</div>
	);
}

export default withAuthZPage(CreateEditRolePageContent, {
	checks: authzCheckFn,
	fallbackOnLoading: (
		<div className={styles.createEditRolePage} data-testid="role-editor-loading">
			<Skeleton active paragraph={{ rows: 8 }} />
		</div>
	),
});
