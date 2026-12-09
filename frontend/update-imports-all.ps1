# PowerShell script to update all relative imports to @/ alias in all src files

$files = Get-ChildItem -Path "src" -Recurse -Filter "*.tsx" | Where-Object { $_.FullName -notmatch "node_modules" }

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    
    # Replace relative imports with @/ alias
    $content = $content -replace 'from "../../../../components/ui/', 'from "@/components/ui/'
    $content = $content -replace 'from "../../../../components/ui"', 'from "@/components/ui"'
    $content = $content -replace 'from "../../../../utils/', 'from "@/utils/'
    $content = $content -replace 'from "../../../../context/', 'from "@/context/'
    $content = $content -replace 'from "../../../../api/', 'from "@/api/'
    $content = $content -replace 'from "../../../../types', 'from "@/types'
    $content = $content -replace 'from "../../../../hooks/', 'from "@/hooks/'
    $content = $content -replace 'from "../../../../components/layout/', 'from "@/components/layout/'
    $content = $content -replace 'from "../../../../components/landing/', 'from "@/components/landing/'
    $content = $content -replace 'from "../../../../components/auth/', 'from "@/components/auth/'
    $content = $content -replace 'from "../../../../components/documents/', 'from "@/components/documents/'
    $content = $content -replace 'from "../../../../components/research/', 'from "@/components/research/'
    $content = $content -replace 'from "../../../../components/chat/', 'from "@/components/chat/'
    $content = $content -replace 'from "../../../../components/comparison/', 'from "@/components/comparison/'
    $content = $content -replace 'from "../../../../components/analysis/', 'from "@/components/analysis/'
    $content = $content -replace 'from "../../../../components/notes/', 'from "@/components/notes/'
    $content = $content -replace 'from "../../../../components/reports/', 'from "@/components/reports/'
    $content = $content -replace 'from "../../../../components/settings/', 'from "@/components/settings/'
    
    # Handle cases with different depths
    $content = $content -replace 'from "../../../components/ui/', 'from "@/components/ui/'
    $content = $content -replace 'from "../../../utils/', 'from "@/utils/'
    $content = $content -replace 'from "../../../context/', 'from "@/context/'
    $content = $content -replace 'from "../../../api/', 'from "@/api/'
    $content = $content -replace 'from "../../../types', 'from "@/types'
    $content = $content -replace 'from "../../../hooks/', 'from "@/hooks/'
    $content = $content -replace 'from "../../../components/layout/', 'from "@/components/layout/'
    $content = $content -replace 'from "../../../components/landing/', 'from "@/components/landing/'
    
    $content = $content -replace 'from "../../components/ui/', 'from "@/components/ui/'
    $content = $content -replace 'from "../../utils/', 'from "@/utils/'
    $content = $content -replace 'from "../../context/', 'from "@/context/'
    $content = $content -replace 'from "../../api/', 'from "@/api/'
    $content = $content -replace 'from "../../types', 'from "@/types'
    $content = $content -replace 'from "../../hooks/', 'from "@/hooks/'
    $content = $content -replace 'from "../../components/layout/', 'from "@/components/layout/'
    $content = $content -replace 'from "../../components/landing/', 'from "@/components/landing/'
    
    $content = $content -replace 'from "../components/ui/', 'from "@/components/ui/'
    $content = $content -replace 'from "../utils/', 'from "@/utils/'
    $content = $content -replace 'from "../context/', 'from "@/context/'
    $content = $content -replace 'from "../api/', 'from "@/api/'
    $content = $content -replace 'from "../types', 'from "@/types'
    $content = $content -replace 'from "../hooks/', 'from "@/hooks/'
    $content = $content -replace 'from "../components/layout/', 'from "@/components/layout/'
    $content = $content -replace 'from "../components/landing/', 'from "@/components/landing/'
    
    Set-Content $file.FullName $content
    Write-Host "Updated: $($file.FullName)"
}

Write-Host "All imports updated!"