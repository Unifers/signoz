import { useTranslation } from 'react-i18next';
import { Controller, useFormContext } from 'react-hook-form';
import { Input } from '@signozhq/ui/input';
import { Input as AntdInput } from 'antd';

import { ChannelSpecFormValues } from '../../CreateAlertChannels/types';
import FormCard from '../FormCard';
import FormField from '../FormField';

const { TextArea } = AntdInput;

interface DiscordProps {
	readOnly: boolean;
}

function Discord({ readOnly }: DiscordProps): JSX.Element {
	const { t } = useTranslation('channels');
	const {
		register,
		control,
		formState: { errors },
	} = useFormContext<ChannelSpecFormValues>();

	return (
		<FormCard title={t('section_connection')}>
			<FormField
				label={t('field_webhook_url')}
				tooltip={t('tooltip_discord_url')}
				error={errors.webhookUrl?.message}
				required
			>
				<Input
					{...register('webhookUrl')}
					aria-required
					testId="webhook-url-textbox"
				/>
			</FormField>

			<FormField label={t('field_discord_title')} error={errors.title?.message}>
				<Controller
					control={control}
					name="title"
					render={({ field }): JSX.Element => (
						<TextArea
							disabled={readOnly}
							rows={4}
							data-testid="title-textarea"
							value={(field.value as string) ?? ''}
							onChange={field.onChange}
						/>
					)}
				/>
			</FormField>

			<FormField
				label={t('field_discord_message')}
				error={errors.message?.message}
			>
				<Controller
					control={control}
					name="message"
					render={({ field }): JSX.Element => (
						<TextArea
							disabled={readOnly}
							data-testid="message-textarea"
							placeholder={t('placeholder_discord_message')}
							value={(field.value as string) ?? ''}
							onChange={field.onChange}
						/>
					)}
				/>
			</FormField>
		</FormCard>
	);
}

export default Discord;
