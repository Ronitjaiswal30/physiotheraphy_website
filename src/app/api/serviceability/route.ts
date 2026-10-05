import { checkServiceability } from "@/lib/booking/serviceability";
import { pincodeSchema } from "@/lib/booking/validation";
import { ApiError, handle, jsonOk } from "@/lib/http";
import { getDomainContext } from "@/lib/server/context";

/** GET /api/serviceability?pincode=XXXXXX → { serviceable, zoneName? } */
export const GET = handle(async (request: Request) => {
  const parsed = pincodeSchema.safeParse(new URL(request.url).searchParams.get("pincode") ?? "");
  if (!parsed.success) throw new ApiError(422, "INVALID_PINCODE", "Enter a valid 6-digit PIN code.");
  const ctx = await getDomainContext();
  const result = await checkServiceability(ctx, ctx.db, parsed.data);
  return jsonOk(
    result.serviceable
      ? { serviceable: true, pincode: result.pincode, zoneName: result.zoneName, devFixture: result.isDevFixture }
      : { serviceable: false, pincode: result.pincode },
  );
});
