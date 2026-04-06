import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

interface UploadReceiptParams {
  userId: number;
  imageUris: string[];
}

function buildReceiptFile(imageUri: string) {
  const filename = imageUri.split("/").pop() ?? "receipt.jpg";
  const match = /\.(\w+)$/.exec(filename);
  const mimeType = match ? `image/${match[1]}` : "image/jpeg";

  return {
    uri: imageUri,
    name: filename,
    type: mimeType,
  } as unknown as Blob;
}

function buildReceiptFormData(imageUris: string[]): FormData {
  const formData = new FormData();

  imageUris.forEach((imageUri) => {
    formData.append("images[]", buildReceiptFile(imageUri));
  });

  return formData;
}

async function uploadReceipt({ userId, imageUris }: UploadReceiptParams): Promise<void> {
  const formData = buildReceiptFormData(imageUris);
  await apiClient.postFormData<void>(
    `/api/v1/users/${userId}/transactions/mass_create`,
    formData
  );
}

export function useUploadReceipt() {
  return useMutation({ mutationFn: uploadReceipt });
}
