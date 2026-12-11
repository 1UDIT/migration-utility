


import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
} from "@/components/ui/breadcrumb";
import { toast } from 'sonner';
import { useSelector } from "react-redux";
import type { RootState } from "@/Redux/Store";
import { NavLink, useLocation, useNavigate } from "react-router";
import { Button } from "../ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { saveAs } from "file-saver";
import { fetchData } from "@/Pages/Object_Details/HandleApiCall/Apicall";
import FetchColumnDetail from "../Column/FetchColumnDetail";
import DownloadReportDialog, { type DownloadChoice } from "./DownloadReportDialog";
import { DropdownMenu, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { ChevronUp, User2 } from "lucide-react";
import { DropdownMenuContent, DropdownMenuItem } from "@radix-ui/react-dropdown-menu";
const basePath = import.meta.env.BASE_URL;

type MigrationDetailsResponse = {
    count?: number;
    details?: Record<string, unknown>[];
    detail?: string;
};

async function fetchMigrationPage(apiBase: string, state: string, page: number) {
    const params = new URLSearchParams({ state, page: String(page), limit: "250" });
    const response = await fetch(`${apiBase}/uuids/migration-details?${params}`);
    const result = await response.json() as MigrationDetailsResponse;
    if (!response.ok) {
        throw new Error(result.detail || `Migration details failed (HTTP ${response.status})`);
    }
    return result;
}

async function fetchMigrationDetails(apiBase: string, state: "COMPLETED" | "FAILED") {
    const first = await fetchMigrationPage(apiBase, state, 1);
    const pageCount = Math.max(1, Math.ceil(Number(first.count || 0) / 250));
    const remaining = await Promise.all(
        Array.from({ length: pageCount - 1 }, (_, index) => fetchMigrationPage(apiBase, state, index + 2))
    );
    return [first, ...remaining].flatMap((result) => result.details || []);
}

const items = [
    {
        title: "Instance View",
        url: "/Dashboard",
    },
    {
        title: "Object Detail",
        url: "/Object",
    },
    {
        title: "Uuid Detail",
        url: "/uuid",
    },
    {
        title: "Masstech-Object Detail",
        url: "/masstech",
    },
    {
        title: "Report",
        url: "/reportViewer",
    },
]

const operatorDisabledItems = new Set([
    "Object Detail",
    "Uuid Detail",
    "Masstech-Object Detail",
    "Report",
]);

interface AppSidebarProps {
    children: ReactNode;
}

export function DefaultLayout({ children }: AppSidebarProps) {
    const [name, setName] = useState<string>('Dashboard');
    const queryClient = useQueryClient();
    const Body = useSelector((state: RootState) => state.tableDownClick.paginationStore);
    const location = useLocation();
    const { Downloadbtn, siteName } = FetchColumnDetail();
    const ipAddress = useSelector((state: RootState) => state.tableDownClick.ipAddressStore);
    const apiPort = useSelector((state: RootState) => state.tableDownClick.apiPort);
    const reportType = useSelector((state: RootState) => state.tableDownClick.reportType);
    const [open, setOpen] = useState<boolean>(false);
    const [downloadChoice, setDownloadChoice] = useState<DownloadChoice>("OBJECT_LIST");
    const navigate = useNavigate();
    const userName = useSelector((state: RootState) => state.tableDownClick.user_Name);


    useEffect(() => {
        locationName();
    }, [location]);

    const locationName = () => {
        switch (location.pathname) {
            case `/`:
                return setName('Running Instances')
            case `/uuid`:
                return setName('Uuid List')
            case `/masstech`:
                return setName('Masstech List')
            case `/reportViewer`:
                setDownloadChoice("Report")
                return setName('Report')
            case `/Object`:
                return setName('Object List')
            default:
                break;
        }
    }

    const getFileNameFromDisposition = (cd: string | null, fallback: string) => {
        if (!cd) return fallback;
        const m = /filename\*?=(?:UTF-8'')?"?([^"]+)"?/i.exec(cd);
        return m?.[1] ? decodeURIComponent(m[1]) : fallback;
    };

    const DownloadReport = useCallback(async (nameUrl: string) => {
        // console.log("downloadChoice", downloadChoice)
        try {
            if (["OBJECT_LIST", "UUID_DETAIL", "MIGRATED_COUNT", "FAILED_COUNT"].includes(downloadChoice)) {

                const ReportsColumn = nameUrl === "Object List"
                    ? [...Downloadbtn?.Objectlist]
                    : downloadChoice === "MIGRATED_COUNT"
                        ? [
                            { header: "UUID", dataKey: "UUID", Order: 1 },
                            { header: "Migration State", dataKey: "migrationState", Order: 2 },
                            { header: "Media Name", dataKey: "mediaName", Order: 3 },
                            { header: "Media Type", dataKey: "mediaType", Order: 4 },
                            { header: "Total Object Count", dataKey: "totalObjectCount", Order: 5 },
                            { header: "Migrated Object Count", dataKey: "migratedObjectCount", Order: 6 },
                            { header: "Progress (%)", dataKey: "migrationCountProgressPercent", Order: 7 },
                            { header: "Start Date", dataKey: "startDate", Order: 8 },
                            { header: "End Date", dataKey: "endDate", Order: 9 },
                            { header: "Remarks", dataKey: "remarks", Order: 10 },
                        ]
                        : downloadChoice === "FAILED_COUNT"
                            ? [
                                { header: "UUID", dataKey: "UUID", Order: 1 },
                                { header: "Migration State", dataKey: "migrationState", Order: 2 },
                                { header: "Media Name", dataKey: "mediaName", Order: 3 },
                                { header: "Media Type", dataKey: "mediaType", Order: 4 },
                                { header: "Total Object Count", dataKey: "totalObjectCount", Order: 5 },
                                { header: "Failed Object Count", dataKey: "failedObjectCount", Order: 6 },
                                { header: "Progress (%)", dataKey: "migrationCountProgressPercent", Order: 7 },
                                { header: "Start Date", dataKey: "startDate", Order: 8 },
                                { header: "End Date", dataKey: "endDate", Order: 9 },
                                { header: "Remarks", dataKey: "remarks", Order: 10 },
                            ]
                            : [...Downloadbtn?.UUID];
                console.log("📥 Generating report...", nameUrl,);

                // Ensure XLSX is loaded
                const xlsx = await import("xlsx");

                if (!Array.isArray(ReportsColumn) || ReportsColumn.length === 0) {
                    console.error("No columns found in config.json → `columns` missing/empty.");
                    return;
                }


                // Fetch “all” data with a stable key; your fetcher can ignore pageSize
                let payload: any[] = [];
                const isMigrationCountReport = downloadChoice === "MIGRATED_COUNT" || downloadChoice === "FAILED_COUNT";

                if (isMigrationCountReport) {
                    const migrationState = downloadChoice === "MIGRATED_COUNT" ? "COMPLETED" : "FAILED";
                    payload = await fetchMigrationDetails(
                        `http://${ipAddress}:${apiPort}`,
                        migrationState
                    );

                    const countKey = downloadChoice === "MIGRATED_COUNT"
                        ? "migratedObjectCount"
                        : "failedObjectCount";
                    payload = payload.filter((item) => Number(item?.[countKey] || 0) > 0);
                } else {
                    const response = await queryClient.fetchQuery({
                        queryKey: ["uuidData", "all", Body],
                        queryFn: async ({ signal }) => {
                            const endpoint = `http://${ipAddress}:${apiPort}/${nameUrl === 'Object List' ? "objects" : "uuids"}?page=0&limit=0`;
                            return fetchData(endpoint, "POST", Body, signal);
                        },
                        staleTime: 0,
                    });

                    payload = Array.isArray(response)
                        ? response
                        : Array.isArray(response?.data)
                            ? response.data
                            : Array.isArray(response?.data?.data)
                                ? response.data.data
                                : [];
                }

                if (payload.length === 0) {
                    console.error("No data available to export.");
                    return;
                }

                // Sort columns by Order (from config.json)
                const sortedColumns = [...ReportsColumn].sort(
                    (a: any, b: any) => (a?.Order ?? 0) - (b?.Order ?? 0)
                );

                // Build the sheet rows using dataKey from config
                const mainHeaders: string[] = sortedColumns.map((c: any) => String(c.header ?? ""));
                const rows: any[][] = payload.map((item: any) =>
                    sortedColumns.map((c: any) => item?.[c.dataKey])
                );

                // Header block (you can customise as needed)
                const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
                const detailHeaders = ["Total Object", "Generated Date"];
                const detailRow = [String(payload.length), today];

                // Assemble worksheet (AOA)
                const wsData: any[] = [];
                wsData.push(detailHeaders);
                wsData.push(detailRow);
                wsData.push([]); // empty line
                wsData.push(mainHeaders);
                rows.forEach(r => wsData.push(r));

                // Auto column widths
                const colWidths: number[] = wsData[3].map((_: any, colIdx: number) =>
                    Math.max(
                        ...wsData.map((row: any[]) => {
                            const v = row?.[colIdx];
                            return v == null ? 0 : String(v).length;
                        })
                    )
                );
                const cols = colWidths.map(w => ({ wch: w + 2 }));

                const ws = xlsx.utils.aoa_to_sheet(wsData);
                (ws as any)["!cols"] = cols;

                const wb = xlsx.utils.book_new();
                xlsx.utils.book_append_sheet(wb, ws, "Data Sheet");

                const workbookData = xlsx.write(wb, { bookType: "xlsx", type: "array" });

                const reportName = nameUrl === "Object List"
                    ? "objects Data Report"
                    : downloadChoice === "MIGRATED_COUNT"
                        ? "UUID Migrated Object Count"
                        : downloadChoice === "FAILED_COUNT"
                            ? "UUID Failed Object Count"
                            : "UUID Details";

                saveAs(
                    new Blob([workbookData], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
                    `${reportName}_${today}.xlsx`
                );
                console.log("✅ Report generated");
                return "Migration Data Report";
            }
            else if (downloadChoice === "CHECKSUM") {
                const endpoint = `http://${ipAddress}:${apiPort}/objects/checkSumDownloader`;
                const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
                const res = await fetch(endpoint, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(Body)
                });

                if (!res.ok) {
                    const msg = await res.text().catch(() => "");
                    throw new Error(msg || `Chart report failed: HTTP ${res.status}`);
                }

                const blob = await res.blob();
                const filename = getFileNameFromDisposition(
                    res.headers.get("content-disposition"),
                    `CheckSumDetail_${today}.xlsx`
                );
                saveAs(blob, filename);
                return filename;
            }
            else {
                const body: any = {
                    reportType: reportType
                };
                const endpoint = `http://${ipAddress}:${apiPort}/Report/DownloadReport`;
                const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
                const res = await fetch(endpoint, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body),
                });

                if (!res.ok) {
                    const msg = await res.text().catch(() => "");
                    throw new Error(msg || `Chart report failed: HTTP ${res.status}`);
                }

                const blob = await res.blob();
                const filename = getFileNameFromDisposition(
                    res.headers.get("content-disposition"),
                    `Yesterday Transfer-${siteName}.zip`
                );

                saveAs(blob, filename);
                return filename;
            }
        }
        catch (err) {
            console.error("❌ DownloadReport failed:", err);
            throw err; // ❌ IMPORTANT
        }
    }, [Body, Downloadbtn, apiPort, downloadChoice, ipAddress, queryClient, reportType, siteName]);

    const handleDialogDownload = useCallback(() => {
        const choiceName = name === "Uuid List"
            ? "Uuid List"
            : downloadChoice === "OBJECT_LIST" ? "Object List" : "CHECKSUM";

        toast.promise(DownloadReport(choiceName), {
            loading: name === "Uuid List"
                ? "Generating UUID XLSX report..."
                : downloadChoice === "OBJECT_LIST"
                    ? "Generating Object List XLSX..."
                    : "Downloading checksum report...",
            success: (fileName) => `${fileName} downloaded`,
            error: (err) => err?.message || "❌ Report download failed",
        });

        setOpen(false);
    }, [downloadChoice, DownloadReport, name]);

    const signOut = useCallback(() => {
        sessionStorage.clear();
        navigate("/");
    }, [navigate])


    return (
        <>
            <SidebarProvider>
                <Sidebar className="bg-[#24303f] text-base font-medium">
                    {/* Logo */}
                    <div className="pr-2 text-center text-blue-400 font-bold">Migration Utility Tool</div>
                    <div className="pr-2 text-center text-blue-300 font-bold">{siteName}</div>
                    <div className="block m-auto p-auto pt-2">
                        <img
                            src={`${basePath}img/Logo.png`}
                            alt="logo"
                            style={{ width: "100%", height: "65px" }}
                            loading="lazy"
                            onError={(e) => {
                                const fallbackSrc = `${basePath}img/logo.png`;
                                const transparent = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";

                                if (!e.currentTarget.src.endsWith("logo.png")) {
                                    e.currentTarget.src = fallbackSrc;
                                } else {
                                    e.currentTarget.src = transparent; // keeps space stable, no flicker
                                }
                            }}

                        />

                    </div>
                    <SidebarContent>
                        <SidebarGroup>
                            <SidebarGroupContent>
                                <SidebarMenu>
                                    {items.map((item) => {
                                        const active = location.pathname === item.url;
                                        const isDisabled =
                                            userName === "operator" && operatorDisabledItems.has(item.title);

                                        return (
                                            <SidebarMenuItem key={item.title}>
                                                <SidebarMenuButton
                                                    asChild
                                                    size="lg"
                                                    className="text-xl"
                                                    disabled={isDisabled}
                                                    variant={active ? "outline" : "default"}
                                                >
                                                    <NavLink
                                                        to={item.url}
                                                        aria-disabled={isDisabled}
                                                        tabIndex={isDisabled ? -1 : undefined}
                                                        onClick={(event) => {
                                                            if (isDisabled) event.preventDefault();
                                                        }}
                                                        className="text-white">
                                                        <span>{item.title}</span>
                                                    </NavLink>

                                                </SidebarMenuButton>
                                            </SidebarMenuItem>
                                        )
                                    })}

                                </SidebarMenu>
                            </SidebarGroupContent>
                        </SidebarGroup>
                    </SidebarContent>
                    <SidebarHeader />
                    <SidebarFooter>
                        <SidebarMenu className="text-white">
                            <SidebarMenuItem>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <SidebarMenuButton className="text-xl">
                                            <User2 /> {userName}
                                            <ChevronUp className="ml-auto" />
                                        </SidebarMenuButton>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent side="top" className="w-[--radix-popper-anchor-width] bg-[#182331] px-3 py-3 rounded-md">
                                        <DropdownMenuItem onClick={signOut}>Sign out</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarFooter>
                </Sidebar>
                <SidebarInset className="h-screen flex flex-col overflow-hidden">
                    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4 bg-[#24303f] w-full">
                        <SidebarTrigger className="-ml-1 text-white" />
                        <Separator orientation="vertical" className="mr-2 h-full bg-[#727272]" />
                        <nav className="flex justify-between w-full">
                            <Breadcrumb className="flex-rows flex">
                                <BreadcrumbList>
                                    <BreadcrumbItem className="hidden md:block text-white font-bold">
                                        <BreadcrumbLink>{name}</BreadcrumbLink>
                                    </BreadcrumbItem>
                                </BreadcrumbList>
                            </Breadcrumb>
                            <Button
                                disabled={name === 'Masstech List' || name === 'Running Instances'}
                                onClick={() => {
                                    name === "Report" ? toast.promise(
                                        DownloadReport(name),
                                        {
                                            loading: "Generating XLSX report...",
                                            success: (fileName) => `${fileName} downloaded`,
                                            error: (err) => err.message || "❌ Report download failed",
                                        }
                                    ) : (() => {
                                        setDownloadChoice(name === "Uuid List" ? "UUID_DETAIL" : "OBJECT_LIST");
                                        setOpen(true);
                                    })()
                                }}
                                className="
                                    hidden md:block
                                    text-white font-semibold shadow-lg
                                    bg-[#007BFF] border-2 border-red-500
                                    rounded-md hover:bg-[#005aaf]
                                    disabled:cursor-not-allowed
                                    "
                                variant="ghost"
                            >
                                Download Report
                            </Button>

                        </nav>
                    </header>
                    <main className="flex-1 flex flex-col bg-[#1a222c] overflow-hidden">{children}</main>
                </SidebarInset>
            </SidebarProvider >

            <DownloadReportDialog
                open={open}
                isUuidList={name === "Uuid List"}
                choice={downloadChoice}
                onChoiceChange={setDownloadChoice}
                onDownload={handleDialogDownload}
                onOpenChange={setOpen}
            />

        </>
    )
}
