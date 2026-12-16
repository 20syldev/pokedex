import { AccountDialog } from "@/components/account/AccountDialog";
import { AccountSync } from "@/components/account/AccountSync";
import { ImportDialog } from "@/components/account/ImportDialog";
import { API_URL } from "@/lib/api";

/**
 * Account features of the whole site, mounted once by the layout and absent without a back end.
 */
export function AccountHost() {
    if (!API_URL) return null;

    return (
        <>
            <AccountSync />
            <AccountDialog />
            <ImportDialog />
        </>
    );
}
