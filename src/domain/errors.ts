export const domainErrorMessages = {
  ACCOUNT_NOT_FOUND: 'Account not found.',
  CATEGORY_NOT_FOUND: 'Category not found.',
  CATEGORY_ARCHIVED: 'This category is archived.',
  CATEGORY_NAME_TAKEN: 'A category with this name already exists.',
  CATEGORY_IN_USE: 'This category is already used by transactions.',
  CATEGORY_TYPE_MISMATCH: 'Choose a category that matches the transaction type.',
  INVALID_AMOUNT: 'Enter an amount greater than zero.',
  INVALID_CATEGORY: 'Enter a category name and icon.',
  INVALID_DATE: 'Enter a valid transaction date.',
  INVALID_TRANSACTION_TYPE: 'Choose income or expense.',
  SYSTEM_CATEGORY: 'System categories cannot be deleted.',
  TRANSACTION_NOT_FOUND: 'Transaction not found.',
} as const;

export type DomainErrorCode = keyof typeof domainErrorMessages;

export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode) {
    super(domainErrorMessages[code]);
    this.name = 'DomainError';
    this.code = code;
  }
}
