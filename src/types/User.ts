export interface UserPreferences {
  theme: "light";
  primaryColor: string;
  language: string;
}

export interface AppUser {
  uid: string;
  name: string;
  email: string;
  profilePictureUrl: string;
  bio: string;
  preferences: UserPreferences;
}