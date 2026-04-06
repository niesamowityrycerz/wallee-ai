/**
 * User object returned by Devise token auth under response.data
 */
export interface User {
  id: number;
  provider: string;
  uid: string;
  allow_password_change: boolean;
  name: string | null;
  nickname: string | null;
  image: string | null;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface SignUpSuccessResponse {
  status: "success";
  data: User;
}
