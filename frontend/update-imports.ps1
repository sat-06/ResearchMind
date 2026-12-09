# PowerShell script to update all relative imports to @/ alias

$files = Get-ChildItem -Path "src\pages" -Recurse -Filter "*.tsx" | Where-Object { $_.FullName -notmatch "node_modules" }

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
    
    # Handle cases with different depths
    $content = $content -replace 'from "../../../components/ui/', 'from "@/components/ui/'
    $content = $content -replace 'from "../../../utils/', 'from "@/utils/'
    $content = $content -replace 'from "../../../context/', 'from "@/context/'
    $content = $content -replace 'from "../../../api/', 'from "@/api/'
    $content = $content -replace 'from "../../../types', 'from "@/types'
    
    $content = $content -replace 'from "../../components/ui/', 'from "@/components/ui/'
    $content = $content -replace 'from "../../utils/', 'from "@/utils/'
    $content = $content -replace 'from "../../context/', 'from "@/context/'
    $content = $content -replace 'from "../../api/', 'from "@/api/'
    $content = $content -replace 'from "../../types', 'from "@/types'
    
    $content = $content -replace 'from "../components/ui/', 'from "@/components/ui/'
    $content = $content -replace 'from "../utils/', 'from "@/utils/'
    $content = $content -replace 'from "../context/', 'from "@/context/'
    $content = $content -replace 'from "../api/', 'from "@/api/'
    $content = $content -replace 'from "../types', 'from "@/types'
    
    Set-Content $file.FullName $content
    Write-Host "Updated: $($file.FullName)"
}

Write-Host "All imports updated!"