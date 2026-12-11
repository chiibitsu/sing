// Placeholder from the foundation. The signing lane replaces this.
export type SignButtonProps = {
  singerId: string;
  singerName: string;
  price: number;
  isSignedIn: boolean;
  isSelf: boolean;
  isHolder: boolean;
  isUnsigned: boolean;
};

export function SignButton({ price, isUnsigned }: SignButtonProps) {
  return (
    <button disabled className="rounded bg-black px-4 py-2 text-white opacity-50">
      {isUnsigned ? "Discover me first" : "Sign"} for {price}
    </button>
  );
}
