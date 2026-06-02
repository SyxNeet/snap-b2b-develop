export async function updateRegistrationCustomer(
  shop: string,
  input: unknown,
  admin?: AdminApiContext,
): Promise<{ success: true } | { success: false; message: string }> {
  const parsed = UpdateCustomerInputSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid customer data" };
  }

  const existing = await prisma.b2bCustomer.findFirst({
    where: { id: parsed.data.id, shop },
  });
  if (!existing) return { success: false, message: "Customer not found" };

  let answerUpdates: QuestionAnswer[] | undefined;
  try {
    answerUpdates =
      parsed.data.answers !== undefined
        ? AnswersArraySchema.parse(parsed.data.answers)
        : undefined;
  } catch {
    return { success: false, message: "Invalid answers" };
  }
  const hasAnswerUpdates = answerUpdates !== undefined;
  const snapshot = parseSnapshot(existing.formSnapshot);
  const nextAnswers = answerUpdates
    ? mergeAnswers(parseAnswers(existing.answers), answerUpdates)
    : parseAnswers(existing.answers);

  if (hasAnswerUpdates) {
    try {
      validateAnswersAgainstForm(
        snapshot.questions,
        snapshot.rules,
        nextAnswers,
      );
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Invalid answers",
      };
    }
  }

  const fieldsFromAnswers = hasAnswerUpdates
    ? extractCustomerFields(snapshot.questions, nextAnswers)
    : null;
  if (
    fieldsFromAnswers?.email &&
    fieldsFromAnswers.email.toLowerCase() !== existing.email.toLowerCase()
  ) {
    return { success: false, message: "Email cannot be changed" };
  }

  const nextProfile = {
    firstName: profileValue(
      parsed.data.firstName,
      fieldsFromAnswers?.firstName,
      existing.firstName,
      hasAnswerUpdates,
    ),
    lastName: profileValue(
      parsed.data.lastName,
      fieldsFromAnswers?.lastName,
      existing.lastName,
      hasAnswerUpdates,
    ),
    company: profileValue(
      parsed.data.company,
      fieldsFromAnswers?.company,
      existing.company,
      hasAnswerUpdates,
    ),
    address: profileValue(
      parsed.data.address,
      fieldsFromAnswers?.address,
      existing.address,
      hasAnswerUpdates,
    ),
    country: profileValue(
      parsed.data.country,
      fieldsFromAnswers?.country,
      existing.country,
      hasAnswerUpdates,
    ),
    taxId: profileValue(
      parsed.data.taxId,
      fieldsFromAnswers?.taxId,
      existing.taxId,
      hasAnswerUpdates,
    ),
    businessType: profileValue(
      parsed.data.businessType,
      fieldsFromAnswers?.businessType,
      existing.businessType,
      hasAnswerUpdates,
    ),
    message: profileValue(
      parsed.data.message,
      fieldsFromAnswers?.message,
      existing.message,
      hasAnswerUpdates,
    ),
    phone: profileValue(
      parsed.data.phone,
      fieldsFromAnswers?.phone,
      existing.phone,
      hasAnswerUpdates,
    ),
  };

  const phone = nextProfile.phone;
  if (phone && phone !== existing.phone) {
    const duplicatePhone = await prisma.b2bCustomer.findFirst({
      where: { shop, phone, id: { not: existing.id } },
      select: { id: true },
    });
    if (duplicatePhone) {
      return { success: false, message: "Phone number already exists" };
    }
  }

  if (existing.status === "APPROVED") {
    if (!admin) {
      return {
        success: false,
        message: "Admin context is required to update approved customers",
      };
    }

    const shopifyCustomer = await findShopifyCustomerForDelete(admin, existing);
    if (!shopifyCustomer?.id) {
      return { success: false, message: "Shopify customer not found" };
    }

    const customerForShopify = {
      ...existing,
      ...nextProfile,
      answers: hasAnswerUpdates ? nextAnswers : existing.answers,
    } as typeof existing;
    const fields = customerFieldsFromSnapshot(customerForShopify);

    await updateShopifyCustomer(admin, {
      id: shopifyCustomer.id,
      firstName: fields.firstName ?? null,
      lastName: fields.lastName ?? null,
      ...(Object.keys(fields.note).length > 0 && {
        note: buildShopifyCustomerNote(fields.note),
      }),
    });
  }

  await prisma.b2bCustomer.update({
    where: { id: existing.id },
    data: {
      ...(hasAnswerUpdates && {
        answers: nextAnswers as unknown as Prisma.InputJsonValue,
      }),
      firstName: nextProfile.firstName,
      lastName: nextProfile.lastName,
      company: nextProfile.company,
      address: nextProfile.address,
      country: nextProfile.country,
      taxId: nextProfile.taxId,
      businessType: nextProfile.businessType,
      message: nextProfile.message,
      phone,
    },
  });

  return { success: true };
}
