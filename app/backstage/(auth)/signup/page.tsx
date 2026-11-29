import type { Metadata } from "next";
import SignUpForm from "./SignUpForm";

export const metadata: Metadata = {
  title: "Create Account · Denver Spotlight Backstage",
};

export default function BackstageSignUpPage() {
  return <SignUpForm />;
}
