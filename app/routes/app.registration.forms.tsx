import {
  type ActionFunctionArgs,
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/node";
import {
  useFetcher,
  useLoaderData,
  useNavigate,
  useNavigation,
} from "@remix-run/react";
import { Modal, TitleBar } from "@shopify/app-bridge-react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  IndexTable,
  InlineStack,
  Layout,
  Page,
  Text,
  Link,
} from "@shopify/polaris";
import {
  AlertTriangleIcon,
  DeleteIcon,
  EditIcon,
  ViewIcon
} from "@shopify/polaris-icons";
import { type Field, useField } from "@shopify/react-form";
import { Fragment, useEffect, useState } from "react";
import { useSessionBannersVisible } from "~/hooks/useSessionBanner";
import prisma from "~/services/db.server";
import { getActiveSubscription } from "~/services/pricing-plan.server";
import {
  getAllForms,
  updateFormsMetafield,
  updateFormStatus,
  updatePageMetafield,
} from "~/services/registration.server";
import { authenticate } from "~/services/shopify.server";
import {
  deleteTranslationData,
  deleteB2BMetafieldTranslate,
  updateRegistrationFormIdsMetafield,
} from "~/services/b2b-translation.server";
import "~/styles/PageHeaderAction.css";

const MODAL_ID = "delete-modal";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const baseResponse = {
    forms: [],
    totalActiveForms: 0,
    activeSubscription: null,
    merchant: null,
  };

  try {
    const {
      session: { shop },
      admin,
    } = await authenticate.admin(request);

    const [forms, totalActiveForms, activeSubscription, merchant] =
      await Promise.all([
        getAllForms(shop),
        prisma.registrationForm.count({
          where: {
            shop,
            status: true,
          },
        }),
        getActiveSubscription(admin.graphql),
        prisma.merchant.findFirst({
          where: {
            shop,
          },
        }),
      ]);

    return json({
      forms,
      totalActiveForms,
      activeSubscription:
        activeSubscription.currentAppInstallation.activeSubscriptions[0],
      merchant,
    });
  } catch (error) {
    console.error(error);
    return json(baseResponse, { status: 500 });
  }
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { session, admin } = await authenticate.admin(request);
    const {
      action,
      data: { id, status },
    } = await request.json();

    let message = "";

    if (action === "update") {
      const form = await updateFormStatus(session.shop, id, status);
      await updatePageMetafield(admin, "gid://shopify/Page/" + form.pageId, {
        type: "registration",
        form,
      });

      message = `Form ${status ? "activated" : "deactivated"}`;
    }
    if (action === "delete") {
      const form = await prisma.registrationForm.findFirst({
        where: { id, shop: session.shop },
      });
      if (form) {
        // Delete form translations first
        await deleteTranslationData(
          session.shop,
          String(id),
          "registration_form",
        );

        // Delete the metafield translation data
        try {
          await deleteB2BMetafieldTranslate(
            admin.graphql,
            String(id),
            "registration_form",
          );
        } catch (error) {
          console.warn("Failed to delete metafield translation:", error);
          // Don't fail the entire operation if metafield deletion fails
        }

        // Delete the form
        await prisma.registrationForm.delete({ where: { id } });

        // Delete the associated Shopify page
        await admin.rest.resources.Page.delete({
          session,
          id: +(form.pageId as any),
        });

        // Update the list of registration form IDs after deletion
        await updateRegistrationFormIdsMetafield(session.shop, admin.graphql);

        message = `Form deleted`;
      }
    }

    await updateFormsMetafield(session.shop, admin);

    return { success: true, message };
  } catch (error) {
    console.error(error);
    return { success: false };
  }
};

export const meta: MetaFunction = () => {
  return [{ title: "Registration-form" }];
};
export default function ManageForm() {
  const navigate = useNavigate();
  const fetcher = useFetcher<any>();
  const navigation = useNavigation();

  const { forms, totalActiveForms, activeSubscription, merchant } =
    useLoaderData<typeof loader>();

  const [currentPage, setCurrentPage] = useState(1);
  const [idToDelete, setIdToDelete] = useState(0);
  const itemsPerPage = 3;
  const totalPage = Math.ceil(forms.length / itemsPerPage);

  const busyAction = useField(false);
  useEffect(() => {
    busyAction.onChange(fetcher.state !== "idle");
  }, [fetcher.state]); //eslint-disable-line

  useEffect(() => {
    if (fetcher.data?.success) {
      shopify.toast.show(fetcher.data.message);
    }
  }, [fetcher.data]);

  const [openWarningBanner, setOpenWarningBanner] = useState(false);
  useEffect(() => {
    if (
      sessionStorage.getItem("registration-warning-banner") !== "false" &&
      forms.length > 0
    ) {
      setOpenWarningBanner(true);
    } else {
      setOpenWarningBanner(false);
    }
  }, [forms.length]);

  const renderStatus = (status: boolean) => {
    return status ? (
      <Badge tone="success">Activated</Badge>
    ) : (
      <Badge tone="new">Deactivated</Badge>
    );
  };

  const { isVisible, dismiss } = useSessionBannersVisible({
    instructionsBanner: "activeBanner",
  });
  const [reachBanner, setReachBanner] = useState(true);

  return (
    <Page
      title="Manage form"
      backAction={{
        content: "Registration",
        url: "/app/registration",
      }}
      primaryAction={
        <Button
          variant="primary"
          onClick={() => {
            navigate("/app/registration/template", {
              state: {
                previousPath: "/app/registration/forms",
              },
            });
          }}
        >
          Create new form
        </Button>
      }
      secondaryActions={
        <button
          type="button"
          data-beacon-article="6777523861ba173e04c2e1c2"
          className="text-blue-700 hover:underline bg-transparent border-none cursor-pointer"
          onClick={() => {
            // Handle the action when clicked
            console.log("Can't find form on your store clicked");
          }}
        >
          Can't find form on your store?
        </button>
      }
    >
      <Box paddingBlockEnd="400">
        <Layout>
          {isVisible("activeBanner") &&
            !activeSubscription &&
            merchant?.subscriptionPlan === "freeV0" &&
            (forms.length === 0 ||
              forms.every((form) => form.status === false)) && (
              <Layout.Section>
                <Banner onDismiss={() => dismiss("activeBanner")}>
                  <BlockStack gap="200">
                    <Text as="p" variant="bodyMd">
                      You can only activate 01 Registration form on your Free
                      plan
                    </Text>

                    <InlineStack align="start">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          navigate("/app/app-plan");
                        }}
                      >
                        Upgrade plan
                      </Button>
                    </InlineStack>
                  </BlockStack>
                </Banner>
              </Layout.Section>
            )}

          {reachBanner &&
            !activeSubscription &&
            merchant?.subscriptionPlan === "freeV0" &&
            totalActiveForms >= 1 && (
              <Layout.Section>
                <Banner
                  onDismiss={() => setReachBanner(false)}
                  icon={AlertTriangleIcon}
                  tone="warning"
                >
                  <BlockStack gap="200">
                    <Text as="p" variant="bodyMd">
                      You have reached the maximum number of active Registration
                      form on your plan ({Math.min(totalActiveForms, 1)}/1)
                    </Text>

                    <InlineStack align="start">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          navigate("/app/app-plan");
                        }}
                        loading={
                          navigation.location?.pathname === "/app/app-plan"
                        }
                      >
                        Upgrade plan
                      </Button>
                    </InlineStack>
                  </BlockStack>
                </Banner>
              </Layout.Section>
            )}

          <Layout.Section>
            <BlockStack gap={"400"}>
              <Card padding="0">
                <div className="relative">
                  <IndexTable
                    loading={fetcher.state !== "idle"}
                    selectable={false}
                    resourceName={{
                      singular: "form",
                      plural: "forms",
                    }}
                    itemCount={forms.length}
                    headings={[
                      { id: "column-header--id", title: "ID" },
                      { id: "column-header--title", title: "Name" },
                      {
                        id: "column-header--status",
                        title: "Status",
                      },
                      {
                        id: "column-header--link",
                        title: "Link",
                      },
                      {
                        id: "column-header--action",
                        title: "Action",
                        alignment: "end",
                      },
                    ]}
                    pagination={{
                      hasNext: currentPage < totalPage,
                      hasPrevious: currentPage > 1,
                      onNext: () => {
                        setCurrentPage((currentPage) => currentPage + 1);
                      },
                      onPrevious: () => {
                        setCurrentPage((currentPage) => currentPage - 1);
                      },
                    }}
                  >
                    {forms
                      .slice(
                        (currentPage - 1) * itemsPerPage,
                        currentPage * itemsPerPage,
                      )
                      .map((form, formIndex) => {
                        return (
                          <Fragment key={form.id}>
                            <IndexTable.Row
                              key={form.id}
                              rowType="data"
                              id={`title-${form.id}`}
                              position={formIndex}
                              accessibilityLabel={`Select all forms which have title ${form.formName}`}
                            >
                              <IndexTable.Cell
                                scope="col"
                                id={`id-${form.id}`}
                                key={`id-${form.id}`}
                              >
                                <Box paddingBlock="150">
                                  <Text
                                    variant="bodyMd"
                                    as="p"
                                    fontWeight="medium"
                                  >
                                    {form.id}
                                  </Text>
                                </Box>
                              </IndexTable.Cell>
                              <IndexTable.Cell
                                scope="col"
                                id={`title-${form.id}`}
                                key={`title-${form.id}`}
                              >
                                <Box paddingBlock="150">
                                  <Text
                                    variant="bodyMd"
                                    as="p"
                                    fontWeight="medium"
                                  >
                                    {form.formName}
                                  </Text>
                                </Box>
                              </IndexTable.Cell>
                              <IndexTable.Cell
                                scope="col"
                                id={`price-${form.id}`}
                                key={`price-${form.id}`}
                              >
                                {renderStatus(form.status)}
                              </IndexTable.Cell>
                              <IndexTable.Cell>
                                {form.handle && (
                                  <Link
                                    url={`https://${form.shop}/pages/${form.handle}`}
                                    target="_blank"
                                    monochrome
                                    removeUnderline
                                  >
                                    <Button icon={ViewIcon} variant="plain" />
                                  </Link>
                                )}
                              </IndexTable.Cell>
                              <IndexTable.Cell key={`remove-${form.id}`}>
                                <div onClick={(e) => e.stopPropagation()}>
                                  <TableActions
                                    id={form.id}
                                    navigate={navigate}
                                    clearSelection={() => {}}
                                    busyAction={busyAction}
                                    onDelete={(id) => {
                                      setIdToDelete(id);
                                      shopify.modal.show(MODAL_ID);
                                    }}
                                  />
                                </div>
                              </IndexTable.Cell>
                            </IndexTable.Row>
                          </Fragment>
                        );
                      })}
                  </IndexTable>
                  {busyAction.value && (
                    <div className="absolute top-0 left-0 w-full h-full z-50 cursor-not-allowed"></div>
                  )}
                </div>
              </Card>

              <Modal id={MODAL_ID}>
                <p
                  style={{
                    padding: "10px",
                  }}
                >
                  Delete form can't be undone. Are you sure you want to delete
                  the selected form?
                </p>
                <TitleBar title="Delete selected form?">
                  <button
                    variant="primary"
                    tone="critical"
                    onClick={() => {
                      fetcher.submit(
                        {
                          action: "delete",
                          data: { id: idToDelete },
                        },
                        {
                          method: "POST",
                          encType: "application/json",
                        },
                      );
                      shopify.modal.hide(MODAL_ID);
                    }}
                  >
                    Delete
                  </button>
                  <button onClick={() => shopify.modal.hide(MODAL_ID)}>
                    Cancel
                  </button>
                </TitleBar>
              </Modal>
              {openWarningBanner && (
                <Banner
                  onDismiss={() => {
                    setOpenWarningBanner(false);
                    sessionStorage.setItem(
                      "registration-warning-banner",
                      "false",
                    );
                  }}
                  icon={AlertTriangleIcon}
                  tone="warning"
                >
                  <BlockStack gap="200">
                    <Text as="p" variant="bodyMd">
                      Please re-save a form when you change to a new theme to
                      prevent broken CSS on your storefront.
                    </Text>
                  </BlockStack>
                </Banner>
              )}
            </BlockStack>
          </Layout.Section>
        </Layout>
      </Box>
    </Page>
  );
}

const TableActions = ({
  id,
  navigate,
  clearSelection,
  busyAction,
  onDelete,
}: {
  id: number;
  navigate: any;
  clearSelection: any;
  busyAction: Field<boolean>;
  onDelete: (id: number) => void;
}) => {
  const fetcher = useFetcher();
  const navigation = useNavigation();

  const busyDelete =
    fetcher.state !== "idle" && (fetcher.json as any)?.action === "delete";

  useEffect(() => {
    busyAction.onChange(fetcher.state !== "idle");
    return () => {
      busyAction.onChange(false);
    };
  }, [fetcher.state]); //eslint-disable-line

  return (
    <InlineStack gap="100" blockAlign="center" align="end">
      <Button
        loading={
          navigation.location?.pathname === `/app/registration/forms/${id}`
        }
        icon={EditIcon}
        variant="plain"
        onClick={() => {
          navigate(`/app/registration/forms/${id}`);
        }}
      />
      <Button
        loading={busyDelete}
        icon={DeleteIcon}
        variant="plain"
        tone="critical"
        onClick={() => {
          onDelete(id);
        }}
      />
    </InlineStack>
  );
};
