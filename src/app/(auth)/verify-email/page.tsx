import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function VerifyEmailPage() {
  return (
    <Card className="text-center shadow-lg">
      <CardHeader>
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary mb-2" />
        <CardTitle className="text-2xl">Email verification</CardTitle>
        <CardDescription>
          If you clicked a verification link, your email status has been updated.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        You can now return to your taxpayer dashboard.
      </CardContent>
      <CardFooter className="justify-center">
        <Button asChild>
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
