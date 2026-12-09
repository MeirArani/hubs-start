import { store } from '#/store/Store';

export function getPromotionTokenForFile(fileId: string) {
  return store.state.uploadPromotionTokens?.find(
    (upload) => upload.fieldId === fileId,
  );
}
