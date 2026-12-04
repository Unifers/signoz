package alertmanagertypes

import (
	"github.com/SigNoz/signoz/pkg/errors"
	"github.com/SigNoz/signoz/pkg/valuer"
	"github.com/prometheus/alertmanager/config"
)

type ChannelDiscordConfig struct {
	SendResolved *bool                        `json:"sendResolved,omitempty" description:"Also notify when the alert resolves. Defaults to true."`
	WebhookURL   string                       `json:"webhookUrl" required:"true" format:"password" description:"The Discord webhook URL. A secret; returned by create, update and fetch by ID, never by list."`
	Title        valuer.UnsetOrNonEmptyString `json:"title,omitzero" description:"Alertmanager template for the embed title; defaults to the Alertmanager Discord default."`
	Message      valuer.UnsetOrNonEmptyString `json:"message,omitzero" description:"Alertmanager template for the embed description; defaults to the Alertmanager Discord default."`
}

func (c *ChannelDiscordConfig) UnmarshalJSON(data []byte) error {
	type alias ChannelDiscordConfig
	if err := decodeStrict(data, (*alias)(c)); err != nil {
		return err
	}

	fillSendResolved(&c.SendResolved, config.DefaultDiscordConfig.VSendResolved)
	c.Title.SetIfUnset(config.DefaultDiscordConfig.Title)
	c.Message.SetIfUnset(config.DefaultDiscordConfig.Message)

	return c.Validate()
}

func (c ChannelDiscordConfig) Validate() error {
	if c.WebhookURL == "" {
		return errors.NewInvalidInputf(ErrCodeAlertmanagerChannelInvalid, "config.spec.webhookUrl is required for a discord channel")
	}

	return nil
}

func (c ChannelDiscordConfig) toUndefaultedReceiver(displayName string) (*Receiver, error) {
	webhookURL, err := parseSecretURL(c.WebhookURL)
	if err != nil {
		return nil, err
	}

	return &Receiver{Receiver: &config.Receiver{
		Name: displayName,
		DiscordConfigs: []*config.DiscordConfig{{
			NotifierConfig: config.NotifierConfig{VSendResolved: resolveSendResolved(c.SendResolved, config.DefaultDiscordConfig.VSendResolved)},
			WebhookURL:     webhookURL,
			Title:          c.Title.StringValue(),
			Message:        c.Message.StringValue(),
		}},
	}}, nil
}

func newChannelDiscordConfigFromReceiver(name string, receiver *Receiver) (ChannelSpec, error) {
	discord := receiver.DiscordConfigs[0]
	sendResolved := discord.VSendResolved

	if err := rejectAnyHTTPAuth(name, discord.HTTPConfig); err != nil {
		return nil, err
	}

	return &ChannelDiscordConfig{
		SendResolved: &sendResolved,
		WebhookURL:   formatSecretURL(discord.WebhookURL),
		Title:        valuer.UnsetIfEmpty(discord.Title),
		Message:      valuer.UnsetIfEmpty(discord.Message),
	}, nil
}
