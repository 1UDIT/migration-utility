import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export type DownloadChoice =
    | "OBJECT_LIST"
    | "CHECKSUM"
    | "UUID_DETAIL"
    | "MIGRATED_COUNT"
    | "FAILED_COUNT"
    | "Report";

type Props = {
    open: boolean;
    isUuidList: boolean;
    choice: DownloadChoice;
    onChoiceChange: (choice: DownloadChoice) => void;
    onDownload: () => void;
    onOpenChange: (open: boolean) => void;
};

const UUID_OPTIONS: Array<{ value: DownloadChoice; label: string }> = [
    { value: "UUID_DETAIL", label: "Download UUID details" },
    { value: "MIGRATED_COUNT", label: "List of migratedObjectCount" },
    { value: "FAILED_COUNT", label: "List of failedObjectCount" },
];

const OBJECT_OPTIONS: Array<{ value: DownloadChoice; label: string }> = [
    { value: "OBJECT_LIST", label: "Object List (XLSX)" },
    { value: "CHECKSUM", label: "Checksum Report" },
];

export default function DownloadReportDialog({
    open,
    isUuidList,
    choice,
    onChoiceChange,
    onDownload,
    onOpenChange,
}: Props) {
    const options = isUuidList ? UUID_OPTIONS : OBJECT_OPTIONS;

    return (
        <Dialog open={open} modal={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[min(90vw,36rem)]">
                <DialogHeader className="pb-4">
                    <DialogTitle className="text-white">Download</DialogTitle>
                    <DialogDescription className="text-gray-300">
                        Choose what you want to download.
                    </DialogDescription>
                </DialogHeader>

                <RadioGroup
                    value={choice}
                    onValueChange={(value) => onChoiceChange(value as DownloadChoice)}
                    className="grid gap-3"
                >
                    {options.map((option) => {
                        const id = `download-${option.value.toLowerCase()}`;
                        return (
                            <div key={option.value} className="flex items-center gap-3 rounded-md border border-gray-600 p-3">
                                <RadioGroupItem value={option.value} id={id} />
                                <Label htmlFor={id} className="cursor-pointer text-white">
                                    {option.label}
                                </Label>
                            </div>
                        );
                    })}
                </RadioGroup>

                <DialogFooter className="gap-2 pt-2 sm:justify-center">
                    <Button type="button" size="lg" onClick={onDownload} className="bg-[#007BFF] px-8 text-white hover:bg-[#005aaf]">
                        Download
                    </Button>
                    <DialogClose asChild>
                        <Button type="button" size="lg" className="bg-[#d94040] px-8 text-white hover:bg-[#b83232]">
                            Close
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
