import {
  ApiKeySession,
  CampaignsApi,
  ListsApi,
  ProfilesApi,
  TemplatesApi,
} from "klaviyo-api";
import invariant from "tiny-invariant";
import util from "util";
import type { SendEmailKlaviyoArgs } from "~/utils/interfaces/klaviyo";

const createProfile = async (
  session: any,
  data: any,
): Promise<string | undefined> => {
  let profileId;

  const profilesApi = new ProfilesApi(session);

  try {
    const profile = await profilesApi.createProfile({
      data: data,
    });

    profileId = profile.body.data.id;
  } catch (error) {
    const errorBody = error.response?.data;
    console.error(
      "Error creating profile",
      util.inspect(errorBody, false, null, true),
    );
    profileId = errorBody?.errors?.find(
      (item) => item.code === "duplicate_profile",
    )?.meta?.duplicate_profile_id;
  }

  return profileId;
};

const createListAndAddProfile = async (
  session: any,
  data: any,
  profileId: string,
) => {
  const listsApi = new ListsApi(session);

  try {
    const list = await listsApi.createList({
      data: data,
    });

    const listId = list.body.data.id;

    await listsApi.createListRelationships(listId, {
      data: [
        {
          type: "profile",
          id: profileId,
        },
      ],
    });

    return listId;
  } catch (error) {
    console.error("Error creating list", error);
  }
};

export const sendEmailByKlaviyo = async (
  input: SendEmailKlaviyoArgs,
  klaviyoApiKey: string,
  firstName?: string,
  lastName?: string,
) => {
  try {
    invariant(klaviyoApiKey, "Klaviyo API key is required");
    const session = new ApiKeySession(klaviyoApiKey);

    const profileId = await createProfile(session, {
      type: "profile",
      attributes: {
        email: input.to,
        firstName: firstName ?? "Unknown",
        lastName: lastName ?? "Unknown",
      },
    });
    console.log("🚀 ~ sendEmailByKlaviyo ~ profileId:", profileId);

    invariant(profileId, "Failed to create profile");

    const listId = await createListAndAddProfile(
      session,
      {
        type: "list",
        attributes: { name: "SnapB2B List " + new Date().toUTCString() },
      },
      profileId,
    );

    invariant(listId, "Failed to create list and add profile");

    // Create template to send email
    const templateId = await createEmailTemplate(session, input.html);

    invariant(templateId, "Fail to create email template");

    await createCampaign(session, listId, templateId, input);
  } catch (error) {
    console.error("Error send email klaviyo", error);
  }
};

async function createCampaign(
  session: ApiKeySession,
  listId: string,
  templateId: string,
  input: SendEmailKlaviyoArgs,
) {
  try {
    const campaignsApi = new CampaignsApi(session);

    const campaign = await campaignsApi.createCampaign({
      data: {
        attributes: {
          name: "SnapB2B " + new Date().toISOString(),
          audiences: {
            included: [listId],
          },
          campaignMessages: {
            data: [
              {
                type: "campaign-message",
                attributes: {
                  channel: "email",
                  label: "The label or name on the message",
                  content: {
                    subject: input.subject,
                    fromEmail: "notification@wizzcommerce.net",
                  },
                },
              },
            ],
          },
          sendOptions: {
            useSmartSending: false,
          },
          sendStrategy: {
            method: "immediate",
          },
        },
        type: "campaign",
      },
    });

    await campaignsApi.createCampaignMessageAssignTemplate({
      data: {
        id: campaign?.body?.data?.relationships?.campaignMessages?.data?.[0]
          .id as string,
        type: "campaign-message",
        relationships: {
          template: {
            data: {
              id: templateId,
              type: "template",
            },
          },
        },
      },
    });

    while (true) {
      try {
        await campaignsApi.createCampaignRecipientEstimationJob({
          data: {
            id: campaign.body.data.id,
            type: "campaign-recipient-estimation-job",
          },
        });
        await campaignsApi.getCampaignRecipientEstimation(
          campaign.body.data.id,
        );

        break;
      } catch (error) {
        // wait for 10 seconds before trying again
        console.log(
          "Waiting for campaign recipient estimation job to complete",
        );
        await new Promise((resolve) => setTimeout(resolve, 15000));
      }
    }

    await campaignsApi.createCampaignSendJob({
      data: {
        id: campaign?.body?.data?.id as string,
        type: "campaign-send-job",
      },
    });

    const listsApi = new ListsApi(session);
    const templatesApi = new TemplatesApi(session);

    await templatesApi.deleteTemplate(templateId);
    await listsApi.deleteList(listId);
  } catch (error) {
    console.error("Error create campaign", JSON.stringify(error));
  }
}

async function createEmailTemplate(session: ApiKeySession, html: string) {
  try {
    const templatesApi = new TemplatesApi(session);
    const response = await templatesApi.createTemplate({
      data: {
        type: "template",
        attributes: {
          name: "SnapB2B Template",
          editorType: "CODE",
          html: html,
        },
      },
    });
    const templateId = response.body.data.id;

    return templateId;
  } catch (error) {
    console.error("Fail to create email template", JSON.stringify(error));
  }
}
