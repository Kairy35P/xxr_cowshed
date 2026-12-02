
import { useEffect, useState } from 'react'
import ExcelJS from 'exceljs'
import {
  saveImage,
  getImage,
  deleteImage,
  getAllImageEntries,
  clearAllImages,
} from './imageDB'
import './App.css'

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [imagesLoaded, setImagesLoaded] = useState(false)
  const [imageUrls, setImageUrls] = useState({})

useEffect(() => {
  const loadImages = async () => {
    try {
      const migrationCompleted = localStorage.getItem(
        'xxr-cowshed-image-migration-completed'
      )

      if (!migrationCompleted) {
        const savedItems = JSON.parse(
          localStorage.getItem('xxr-cowshed-items-backup-before-idb')
        ) || []

        for (const item of savedItems) {
          if (item.image) {
            await saveImage(item.id, item.image)
          }
        }

        localStorage.setItem(
          'xxr-cowshed-image-migration-completed',
          'true'
        )

        console.log('Image migration completed!')
      }

      const loadedImages = {}

      const currentItems = JSON.parse(
        localStorage.getItem('xxr-cowshed-items')
      ) || []

      for (const item of currentItems) {
        const image = await getImage(item.id)

        if (image) {
          loadedImages[item.id] = image
        }
      }

      setImageUrls(loadedImages)
      setImagesLoaded(true)

    } catch (error) {
      console.error('Image loading failed:', error)
    }
  }

  loadImages()
}, [])


  const [items, setItems] = useState(() => {
    try {
      const savedItems = localStorage.getItem('xxr-cowshed-items')
      return savedItems ? JSON.parse(savedItems) : []
    } catch (error) {
      console.error('Failed to load inventory:', error)
      return []
    }
  })
const [activities, setActivities] = useState(() => {
  try {
    const savedActivities = localStorage.getItem('xxr-cowshed-activities')
    return savedActivities ? JSON.parse(savedActivities) : []
  } catch (error) {
    console.error('Failed to load activities:', error)
    return []
  }
})

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingItemId, setEditingItemId] = useState(null)
  const [itemName, setItemName] = useState('')
  const [itemCategory, setItemCategory] = useState('')
  const [itemQuantity, setItemQuantity] = useState('')
  const [itemDescription, setItemDescription] = useState('')
  const [itemImage, setItemImage] = useState('')
  const [selectedImage, setSelectedImage] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')

  const [categories, setCategories] = useState(() => {
    try {
      const savedCategories = localStorage.getItem('xxr-cowshed-categories')
      return savedCategories
        ? JSON.parse(savedCategories)
        : ['Equipment', 'Tools', 'Others']
    } catch (error) {
      console.error('Failed to load categories:', error)
      return ['Equipment', 'Tools', 'Others']
    }
  })

  const [newCategoryName, setNewCategoryName] = useState('')
  const [editingCategory, setEditingCategory] = useState(null)
  const [editedCategoryName, setEditedCategoryName] = useState('')

    // Category colours for PDF and Excel exports
  const [categoryColors, setCategoryColors] = useState(() => {
    try {
      const savedColors = localStorage.getItem('xxr-cowshed-category-colors')
      return savedColors ? JSON.parse(savedColors) : {}
    } catch (error) {
      console.error('Failed to load category colours:', error)
      return {}
    }
  })

  // Custom category order for PDF and Excel exports
  const [exportCategoryOrder, setExportCategoryOrder] = useState(() => {
    try {
      const savedOrder = localStorage.getItem('xxr-cowshed-export-category-order')
      const parsedOrder = savedOrder ? JSON.parse(savedOrder) : []

      return [
        ...parsedOrder.filter((category) => categories.includes(category)),
        ...categories.filter((category) => !parsedOrder.includes(category)),
      ]
    } catch (error) {
      console.error('Failed to load export category order:', error)
      return categories
    }
  })

  // Save inventory to local storage
  useEffect(() => {
    localStorage.setItem(
      'xxr-cowshed-items',
      JSON.stringify(items)
    )
  }, [items])

  // Save categories to local storage
  useEffect(() => {
    localStorage.setItem(
      'xxr-cowshed-categories',
      JSON.stringify(categories)
    )
  }, [categories])

    // Save category colours to local storage
  useEffect(() => {
    localStorage.setItem(
      'xxr-cowshed-category-colors',
      JSON.stringify(categoryColors)
    )
  }, [categoryColors])

  // Save export category order to local storage
  useEffect(() => {
    localStorage.setItem(
      'xxr-cowshed-export-category-order',
      JSON.stringify(exportCategoryOrder)
    )
  }, [exportCategoryOrder])

  // Save activities to local storage
useEffect(() => {
  localStorage.setItem(
    'xxr-cowshed-activities',
    JSON.stringify(activities)
  )
}, [activities])

  const totalItems = items.length

  const totalCategories = new Set(
    items.map((item) => item.category)
  ).size

  // Search and filter inventory
  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase())

    const matchesCategory =
      categoryFilter === 'All' || item.category === categoryFilter

    return matchesSearch && matchesCategory
  })

  // Sort inventory
  const sortedItems = [...filteredItems].sort((a, b) => {
    const aStartsWithNumber = /^\d/.test(a.name)
    const bStartsWithNumber = /^\d/.test(b.name)

    if (aStartsWithNumber && !bStartsWithNumber) return -1
    if (!aStartsWithNumber && bStartsWithNumber) return 1

    return a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: 'base'
    })
  })

const handleBackup = async () => {
  try {
    const images = await getAllImageEntries()

    const backupData = {
      version: 1,
      createdAt: new Date().toISOString(),
      items,
      categories,
      activities,
      images,
    }

    const backupBlob = new Blob(
      [JSON.stringify(backupData, null, 2)],
      { type: 'application/json' }
    )

    const downloadUrl = URL.createObjectURL(backupBlob)
    const link = document.createElement('a')

    link.href = downloadUrl
    link.download = `XXR-Cowshed-Backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`

    link.click()
    URL.revokeObjectURL(downloadUrl)

    alert('Backup created successfully!')
  } catch (error) {
    console.error('Backup failed:', error)
    alert('Failed to create backup. Please try again.')
  }
}




const handlePDFExport = async () => {
  const printWindow = window.open('', '_blank')

  if (!printWindow) {
    alert('Please allow pop-ups to export the PDF.')
    return
  }

  try {
    const reportDate = new Date().toLocaleDateString()

    const escapeHTML = (value) =>
      String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char])

    // Retrieve every item's image from IndexedDB
    const itemsWithImages = await Promise.all(
      items.map(async (item) => {
        const image = imageUrls[item.id] || await getImage(item.id)

        return {
          ...item,
          exportImage: image || '',
        }
      })
    )

    // Prepare category order
    const orderedCategories = [
      ...exportCategoryOrder,
      ...categories.filter(
        (category) => !exportCategoryOrder.includes(category)
      ),
    ]

    const extraCategories = [
      ...new Set(
        itemsWithImages
          .map((item) => item.category || 'Uncategorised')
          .filter((category) => !orderedCategories.includes(category))
      ),
    ]

    const finalCategoryOrder = [
      ...orderedCategories,
      ...extraCategories,
    ]

    let itemNumber = 1

    // Create category sections
    const categorySections = finalCategoryOrder.map((category) => {
      const categoryItems = itemsWithImages.filter(
        (item) => (item.category || 'Uncategorised') === category
      )

      if (categoryItems.length === 0) return ''

      const categoryColor = /^#[0-9A-Fa-f]{6}$/.test(
        categoryColors[category] || ''
      )
        ? categoryColors[category]
        : '#64748b'

      const rows = categoryItems.map((item) => {
        const imageHTML = item.exportImage
          ? `<img class="item-image" src="${escapeHTML(item.exportImage)}" alt="Item Image">`
          : '<span class="no-image">No Image</span>'

        return `
          <tr>
            <td>${itemNumber++}</td>
            <td class="image-cell">${imageHTML}</td>
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.quantity)}</td>
            <td>${escapeHTML(item.description || '-')}</td>
          </tr>
        `
      }).join('')

      return `
        <section class="category-section">
          <div class="category-heading"
            style="background-color: ${categoryColor};">
            <h2>${escapeHTML(category)}</h2>
            <span>${categoryItems.length} items</span>
          </div>

          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Image</th>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Description</th>
              </tr>
            </thead>

            <tbody>
              ${rows}
            </tbody>
          </table>
        </section>
      `
    }).join('')

    const totalQuantity = items.reduce(
      (total, item) => total + (Number(item.quantity) || 0),
      0
    )

    printWindow.onload = () => {
      printWindow.focus()
      printWindow.print()
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>XXR Cowshed Inventory Report</title>

          <style>
            * {
              box-sizing: border-box;
            }

            body {
              font-family: Arial, sans-serif;
              padding: 30px;
              color: #1e293b;
            }

            .report-header {
              border-bottom: 3px solid #334155;
              padding-bottom: 18px;
              margin-bottom: 25px;
            }

            h1 {
              font-size: 28px;
              margin: 0 0 5px;
            }

            .subtitle {
              color: #64748b;
              margin: 0;
            }

            .report-date {
              margin-top: 15px;
              font-size: 12px;
              color: #64748b;
            }

            .summary {
              display: flex;
              gap: 15px;
              margin: 20px 0 30px;
            }

            .summary-card {
              flex: 1;
              padding: 15px;
              border: 1px solid #cbd5e1;
              border-radius: 8px;
            }

            .summary-card span {
              display: block;
              font-size: 11px;
              color: #64748b;
              margin-bottom: 6px;
            }

            .summary-card strong {
              font-size: 22px;
            }

            .category-section {
              margin-bottom: 30px;
            }

            .category-heading {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 12px 15px;
              color: white;
              border-radius: 6px 6px 0 0;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }

            .category-heading h2 {
              margin: 0;
              font-size: 16px;
            }

            .category-heading span {
              font-size: 12px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
            }

            th, td {
              border: 1px solid #cbd5e1;
              padding: 8px;
              text-align: left;
              font-size: 11px;
              overflow-wrap: anywhere;
            }

            th {
              background: #f1f5f9;
              color: #334155;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }

            .image-cell {
              width: 90px;
              text-align: center;
              vertical-align: middle;
            }

            .item-image {
              width: 75px;
              height: 65px;
              object-fit: contain;
            }

            .no-image {
              font-size: 9px;
              color: #94a3b8;
            }

            tbody tr:nth-child(even) {
              background: #f8fafc;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }

            .empty-message {
              color: #64748b;
              padding: 20px 0;
            }

            @media print {
              body {
                padding: 0;
              }

              @page {
                margin: 15mm;

                @bottom-right {
                  content: "Page " counter(page);
                  font-size: 10px;
                  color: #64748b;
                }
              }

              .category-heading {
                break-after: avoid;
              }

              tr {
                break-inside: avoid;
              }

              img {
                print-color-adjust: exact;
                -webkit-print-color-adjust: exact;
              }
            }
          </style>
        </head>

        <body>
          <div class="report-header">
            <h1>XXR Cowshed</h1>
            <p class="subtitle">Inventory Management Report</p>
            <p class="report-date">
              Generated on: ${reportDate}
            </p>
          </div>

          <div class="summary">
            <div class="summary-card">
              <span>Total Inventory Records</span>
              <strong>${items.length}</strong>
            </div>

            <div class="summary-card">
              <span>Total Quantity</span>
              <strong>${totalQuantity}</strong>
            </div>

            <div class="summary-card">
              <span>Categories</span>
              <strong>${categories.length}</strong>
            </div>
          </div>

          ${categorySections || '<p class="empty-message">No inventory items available.</p>'}
        </body>
      </html>
    `)

    printWindow.document.close()

  } catch (error) {
    console.error('PDF export failed:', error)
    printWindow.close()
    alert('Failed to export PDF. Please try again.')
  }
}




const handleExcelExport = async () => {
  try {
    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet('Inventory')

    // Prepare category order
    const orderedCategories = [
      ...exportCategoryOrder,
      ...categories.filter(
        (category) => !exportCategoryOrder.includes(category)
      ),
    ]

    const extraCategories = [
      ...new Set(
        items
          .map((item) => item.category || 'Uncategorised')
          .filter((category) => !orderedCategories.includes(category))
      ),
    ]

    const finalCategoryOrder = [
      ...orderedCategories,
      ...extraCategories,
    ]

    // Sort all items using the selected category order
    const sortedExportItems = finalCategoryOrder.flatMap((category) =>
      items.filter(
        (item) => (item.category || 'Uncategorised') === category
      )
    )

    // Convert images to PNG for Excel compatibility
    const convertImageToPNG = (dataUrl) =>
      new Promise((resolve, reject) => {
        const image = new Image()

        image.onload = () => {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth
            canvas.height = image.naturalHeight

            const context = canvas.getContext('2d')
            context.drawImage(image, 0, 0)

            const pngBase64 = canvas.toDataURL('image/png').split(',')[1]
            resolve(pngBase64)
          } catch (error) {
            reject(error)
          }
        }

        image.onerror = () => reject(new Error('Image conversion failed'))
        image.src = dataUrl
      })

    // Get category colours
    const getCategoryColor = (category) => {
      const color = categoryColors[category] || '#64748b'

      return /^#[0-9A-Fa-f]{6}$/.test(color)
        ? `FF${color.slice(1).toUpperCase()}`
        : 'FF64748B'
    }

    // Choose readable text colour
    const getTextColor = (category) => {
      const hex = getCategoryColor(category).slice(2)

      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)

      const brightness = (r * 299 + g * 587 + b * 114) / 1000

      return brightness > 150 ? 'FF000000' : 'FFFFFFFF'
    }

    // Define Excel columns
    worksheet.columns = [
      { header: 'No.', key: 'no', width: 8 },
      { header: 'Image', key: 'image', width: 16 },
      { header: 'Item Name', key: 'name', width: 25 },
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Quantity', key: 'quantity', width: 12 },
      { header: 'Description', key: 'description', width: 35 },
    ]

    // Add inventory items and embed their images
    for (let index = 0; index < sortedExportItems.length; index++) {
      const item = sortedExportItems[index]
      const category = item.category || 'Uncategorised'

      const row = worksheet.addRow({
        no: index + 1,
        image: 'No Image',
        name: item.name,
        category,
        quantity: item.quantity,
        description: item.description || '-',
      })

      row.height = 55

      // Apply category colour
      const categoryCell = row.getCell(4)

      categoryCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: getCategoryColor(category) },
      }

      categoryCell.font = {
        bold: true,
        color: { argb: getTextColor(category) },
      }

      // Style row cells
      row.eachCell((cell) => {
        cell.alignment = {
          vertical: 'middle',
          wrapText: true,
        }

        cell.border = {
          bottom: {
            style: 'thin',
            color: { argb: 'FFE2E8F0' },
          },
        }
      })

      // Retrieve and embed the item's image
      try {
        const imageData = imageUrls[item.id] || await getImage(item.id)

        if (imageData) {
          const pngBase64 = await convertImageToPNG(imageData)

          const imageId = workbook.addImage({
            base64: pngBase64,
            extension: 'png',
          })

          row.getCell(2).value = null

          worksheet.addImage(imageId, {
            tl: {
              col: 1,
              row: row.number - 1,
            },
            ext: {
              width: 75,
              height: 50,
            },
          })
        }
      } catch (imageError) {
        console.warn(
          `Could not export image for ${item.name}:`,
          imageError
        )
      }
    }

    // Style column headers
    const headerRow = worksheet.getRow(1)

    headerRow.font = {
      bold: true,
      color: { argb: 'FFFFFFFF' },
    }

    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF334155' },
    }

    headerRow.alignment = {
      vertical: 'middle',
      horizontal: 'center',
    }

    headerRow.height = 24

    // Enable filtering
    if (sortedExportItems.length > 0) {
      worksheet.autoFilter = {
        from: 'A1',
        to: `F${sortedExportItems.length + 1}`,
      }
    }

    // Freeze column headers
    worksheet.views = [
      { state: 'frozen', ySplit: 1 },
    ]

    // Generate Excel file
    const buffer = await workbook.xlsx.writeBuffer()

    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `XXR-Cowshed-Inventory-${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`

    link.click()

    URL.revokeObjectURL(url)

    alert('Excel file exported successfully!')
  } catch (error) {
    console.error('Excel export failed:', error)
    alert('Failed to export Excel file. Please try again.')
  }
}





const handleRestore = async (e) => {
  const file = e.target.files[0]

  if (!file) return

  try {
    const fileText = await file.text()
    const backupData = JSON.parse(fileText)

    if (
      backupData.version !== 1 ||
      !Array.isArray(backupData.items) ||
      !Array.isArray(backupData.categories) ||
      !Array.isArray(backupData.activities) ||
      !Array.isArray(backupData.images)
    ) {
      throw new Error('Invalid backup file')
    }

    const confirmed = window.confirm(
      'Restoring this backup will replace your current inventory, categories, activities, and images. Continue?'
    )

    if (!confirmed) {
      e.target.value = ''
      return
    }

    await clearAllImages()

    for (const entry of backupData.images) {
      await saveImage(entry.id, entry.image)
    }

    setItems(backupData.items)
    setCategories(backupData.categories)
    setActivities(backupData.activities)

    const restoredImageUrls = {}

    for (const entry of backupData.images) {
      restoredImageUrls[entry.id] = entry.image
    }

    setImageUrls(restoredImageUrls)

    alert('Backup restored successfully!')
  } catch (error) {
    console.error('Restore failed:', error)
    alert('Failed to restore backup. Please check the file.')
  }

  e.target.value = ''
}


  // Handle item image selection
const handleImageChange = (e) => {
  const file = e.target.files[0]

  if (!file) return

  if (!file.type.startsWith('image/')) {
    alert('Please select an image file.')
    return
  }

  if (file.size > 10 * 1024 * 1024) {
  alert('Image size must be less than 10MB.')
  return
}

  const reader = new FileReader()

  reader.onloadend = () => {
    setItemImage(reader.result)
  }

  reader.readAsDataURL(file)
}


  // Add or update inventory item

const handleAddItem = async () => {
  if (
    !itemName.trim() ||
    !itemCategory ||
    itemQuantity === '' ||
    Number(itemQuantity) < 0
  ) {
    alert('Please complete all fields correctly.')
    return
  }

  try {
    if (editingItemId !== null) {
      if (itemImage) {
        await saveImage(editingItemId, itemImage)
      } else {
        await deleteImage(editingItemId)
      }

      setImageUrls((prevImages) => {
        const updatedImages = { ...prevImages }

        if (itemImage) {
          updatedImages[editingItemId] = itemImage
        } else {
          delete updatedImages[editingItemId]
        }

        return updatedImages
      })

      setItems((prevItems) =>
        prevItems.map((item) => {
          if (item.id === editingItemId) {
            const { image, ...itemWithoutImage } = item

            return {
              ...itemWithoutImage,
              name: itemName,
              category: itemCategory,
              quantity: Number(itemQuantity),
              description: itemDescription
            }
          }

          return item
        })
      )
    } else {
      const newItem = {
        id: Date.now(),
        name: itemName,
        category: itemCategory,
        quantity: Number(itemQuantity),
        description: itemDescription
      }

      if (itemImage) {
        await saveImage(newItem.id, itemImage)

        setImageUrls((prevImages) => ({
          ...prevImages,
          [newItem.id]: itemImage
        }))
      }

      setItems((prevItems) => [...prevItems, newItem])

      setActivities((prevActivities) => [
        {
          id: Date.now(),
          type: 'added',
          itemName: newItem.name,
          category: newItem.category,
          date: new Date().toISOString()
        },
        ...prevActivities
      ].slice(0, 20))
    }

    // Reset form
    setItemName('')
    setItemCategory('')
    setItemQuantity('')
    setItemDescription('')
    setItemImage('')
    setEditingItemId(null)
    setShowAddForm(false)

  } catch (error) {
    console.error('Failed to save item image:', error)
    alert('Failed to save the item image. Please try again.')
  }
}


  // Delete inventory item
const handleDeleteItem = async (id) => {
  const confirmDelete = window.confirm(
    'Are you sure you want to delete this item?'
  )

  if (confirmDelete) {
    try {
      await deleteImage(id)

      setImageUrls((prevImages) => {
        const updatedImages = { ...prevImages }
        delete updatedImages[id]
        return updatedImages
      })

      const deletedItem = items.find((item) => item.id === id)

      if (deletedItem) {
        setActivities((prevActivities) => [
          {
            id: Date.now(),
            type: 'deleted',
            itemName: deletedItem.name,
            category: deletedItem.category,
            date: new Date().toISOString()
          },
          ...prevActivities
        ].slice(0, 20))
      }

      setItems((prevItems) =>
        prevItems.filter((item) => item.id !== id)
      )

    } catch (error) {
      console.error('Failed to delete item image:', error)
      alert('Failed to delete the item. Please try again.')
    }
  }
}


  // Open a category in Inventory
  const handleCategoryClick = (category) => {
    setCategoryFilter(category)
    setSearchTerm('')
    setActivePage('Inventory')
  }

  // Add category
  const handleAddCategory = () => {
    const trimmedName = newCategoryName.trim()

    if (!trimmedName) {
      alert('Please enter a category name.')
      return
    }

    if (
      categories.some(
        (category) => category.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      alert('This category already exists.')
      return
    }

    setCategories((prevCategories) => [...prevCategories, trimmedName])

    setExportCategoryOrder((prevOrder) => [...prevOrder, trimmedName])

    setNewCategoryName('')
  }

  // Rename category
  const handleEditCategory = (category) => {
    const trimmedName = editedCategoryName.trim()

    if (!trimmedName) {
      alert('Please enter a category name.')
      return
    }

    if (
      categories.some(
        (existingCategory) =>
          existingCategory !== category &&
          existingCategory.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      alert('This category already exists.')
      return
    }

    setCategories((prevCategories) =>
      prevCategories.map((item) =>
        item === category ? trimmedName : item
      )
    )

    setItems((prevItems) =>
      prevItems.map((item) =>
        item.category === category
          ? { ...item, category: trimmedName }
          : item
      )
    )

    // Preserve the category's position in export order
    setExportCategoryOrder((prevOrder) =>
      prevOrder.map((item) =>
        item === category ? trimmedName : item
      )
    )

    // Preserve the category's selected colour
    setCategoryColors((prevColors) => {
      const updatedColors = { ...prevColors }

      if (prevColors[category]) {
        updatedColors[trimmedName] = prevColors[category]
      }

      delete updatedColors[category]

      return updatedColors
    })

    if (categoryFilter === category) {
      setCategoryFilter(trimmedName)
    }

    setEditingCategory(null)
    setEditedCategoryName('')
  }

  // Delete category
  const handleDeleteCategory = (category) => {
    const categoryItems = items.filter(
      (item) => item.category === category
    )

    if (categoryItems.length > 0) {
      alert('Please move all items out of this category before deleting it.')
      return
    }

    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${category}"?`
    )

    if (confirmDelete) {
      setCategories((prevCategories) =>
        prevCategories.filter((item) => item !== category)
      )

      // Remove category from export order
      setExportCategoryOrder((prevOrder) =>
        prevOrder.filter((item) => item !== category)
      )

      // Remove category colour
      setCategoryColors((prevColors) => {
        const updatedColors = { ...prevColors }
        delete updatedColors[category]
        return updatedColors
      })

      if (categoryFilter === category) {
        setCategoryFilter('All')
      }
    }
  }

  // Edit inventory item

const handleEditItem = (item) => {
  setEditingItemId(item.id)
  setItemName(item.name)
  setItemCategory(item.category)
  setItemQuantity(String(item.quantity))
  setItemDescription(item.description || '')
  setItemImage(imageUrls[item.id] || item.image || '')
  setShowAddForm(true)
}


  // Cancel inventory form
  const handleCancelForm = () => {
    setShowAddForm(false)
    setEditingItemId(null)
    setItemName('')
    setItemCategory('')
    setItemQuantity('')
    setItemDescription('')
    setItemImage('')
  }

  const menuItems = [
  'Dashboard',
  'Inventory',
  'Categories',
  'Backup & Restore'
]

  return (
  <>
    {selectedImage && (
  <div
    className="image-modal"
    onClick={() => setSelectedImage(null)}
  >
    <button
      className="close-image-modal"
      onClick={() => setSelectedImage(null)}
    >
      &times;
    </button>

    <img
      src={selectedImage}
      alt="Enlarged Item"
      onClick={(e) => e.stopPropagation()}
    />
  </div>
)}
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="logo">
  <img src="/club-logo.png" alt="Club Logo" />
  <h2>XXR Cowshed</h2>
  <p>Storage Management</p>
</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item}
              className={`nav-link ${activePage === item ? 'active' : ''}`}
              onClick={() => setActivePage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <p>XXR Cowshed v1.0</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main">

        {/* DASHBOARD */}
        {activePage === 'Dashboard' && (
          <>
            <section className="welcome">
              <div>
                <p className="welcome-label">OVERVIEW</p>
                <h1>Welcome to XXR Cowshed 👋</h1>
                <p className="welcome-text">
                  Here's what's happening in your storage today.
                </p>
              </div>
            </section>

            <section className="dashboard">
              <div className="card">
                <div className="card-icon">📦</div>
                <h3>Total Items</h3>
                <p>{totalItems}</p>
                <span>Items currently stored</span>
              </div>

              <div className="card category-card">
                <div className="card-icon">🏷️</div>
                <h3>Categories</h3>
                <p>{totalCategories}</p>

                <div className="dashboard-category-list">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => handleCategoryClick(category)}
                    >
                      {category}
                      <span>
                        {items.filter((item) => item.category === category).length}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

            </section>

            <section className="dashboard-bottom">

  <div className="panel recent-activity">
    <h2>Recent Activity</h2>
    <p className="panel-description">
      Latest changes in your storage.
    </p>

    <div className="activity-list">
      {activities.length === 0 ? (
        <p>No recent activities yet.</p>
      ) : (
        activities.map((activity) => (
          <div className="activity-item" key={activity.id}>
            <span className="activity-icon">
              {activity.type === 'added' ? '➕' : '🗑️'}
            </span>

            <div>
              <h4>
                {activity.type === 'added' ? 'Item Added' : 'Item Deleted'}
              </h4>

              <p>
                {activity.itemName} ({activity.category})
              </p>

              <small>
                {new Date(activity.date).toLocaleString()}
              </small>
            </div>
          </div>
        ))
      )}
    </div>
  </div>

</section>
          </>
        )}

        {/* INVENTORY */}
        {activePage === 'Inventory' && (
          <section className="inventory-page">

            <div className="page-heading">
              <div>
                <p className="welcome-label">MANAGEMENT</p>
                <h1>Inventory</h1>
                <p className="welcome-text">
                  Manage and organise your storage items.
                </p>
              </div>

              <button
                className="add-button"
                onClick={() => setShowAddForm(true)}
              >
                + Add Item
              </button>
            </div>

            {/* Add / Edit Item Form */}
            {showAddForm && (
              <div className="inventory-panel">
                <div className="inventory-panel-heading">
                  <h2>{editingItemId !== null ? 'Edit Item' : 'Add New Item'}</h2>

                  <button onClick={handleCancelForm}>
                    ✕
                  </button>
                </div>

                <div className="add-item-form">

                  <div className="form-group">
                    <label>Item Name</label>
                    <input
                      type="text"
                      placeholder="Enter item name..."
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Category</label>
                    <select
                      value={itemCategory}
                      onChange={(e) => setItemCategory(e.target.value)}
                    >
                      <option value="">Select category</option>

                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Quantity</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Enter quantity..."
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      placeholder="Enter item description..."
                      rows="3"
                      value={itemDescription}
                      onChange={(e) => setItemDescription(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
  <label>Item Image</label>
  <input
    type="file"
    accept="image/*"
    onChange={handleImageChange}
  />

  {itemImage && (
  <div className="image-preview">
    <img src={itemImage} alt="Item Preview" />

    <button
      type="button"
      className="remove-image-button"
      onClick={() => setItemImage('')}
    >
      Remove Image
    </button>
  </div>
)}
</div>

                  <div className="form-actions">
                    <button
                      className="cancel-button"
                      onClick={handleCancelForm}
                    >
                      Cancel
                    </button>

                    <button
                      className="save-button"
                      onClick={handleAddItem}
                    >
                      {editingItemId !== null ? 'Update Item' : 'Save Item'}
                    </button>
                  </div>

                </div>
              </div>
            )}

            {/* Search and Filter */}
            <div className="inventory-toolbar">
              <input
                type="text"
                placeholder="Search items..."
                className="search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                className="category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            {/* Inventory Table */}
            <div className="inventory-panel">

              <div className="inventory-panel-heading">
                <h2>All Items</h2>
                <span>{items.length} items</span>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
  <th>No.</th>
  <th>Image</th>
  <th>Item</th>
  <th>Category</th>
  <th>Quantity</th>
  <th>Description</th>
  <th>Actions</th>
</tr>
                  </thead>

                  <tbody>
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="empty-inventory">
                          <div>
                            <span>📦</span>
                            <h3>No items yet</h3>
                            <p>Your inventory items will appear here.</p>
                          </div>
                        </td>
                      </tr>
                    ) : filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-inventory">
                          <div>
                            <span>🔍</span>
                            <h3>No matching items</h3>
                            <p>Try searching with another name.</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      sortedItems.map((item, index) => (
  <tr key={item.id}>
    <td>{index + 1}</td>

    <td>
  {imageUrls[item.id] || item.image ? (
    <img
      src={imageUrls[item.id] || item.image}
      alt={item.name}
      className="inventory-item-image"
      onClick={() => setSelectedImage(imageUrls[item.id] || item.image)}
      style={{ cursor: 'pointer' }}
    />
  ) : (
    <span className="no-image">No Image</span>
  )}
</td>

    <td>{item.name}</td>
    <td>{item.category}</td>
                          <td>{item.quantity}</td>
                          <td>{item.description || '-'}</td>
                          <td>
                            <button
                              className="edit-button"
                              onClick={() => handleEditItem(item)}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-button"
                              onClick={() => handleDeleteItem(item.id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>

                </table>
              </div>
            </div>

          </section>
        )}

        {/* CATEGORIES */}
        {activePage === 'Categories' && (
          <section className="categories-page">

            <div className="page-heading">
              <div>
                <p className="welcome-label">ORGANISATION</p>
                <h1>Categories</h1>
                <p className="welcome-text">
                  Browse your inventory by category.
                </p>
              </div>
            </div>

            {/* Category Management */}
            <div className="inventory-panel category-management">

              <div className="inventory-panel-heading">
                <h2>Manage Categories</h2>
                <span>{categories.length} categories</span>
              </div>

              <div className="category-add-form">
                <input
                  type="text"
                  placeholder="Enter new category name..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                />

                <button
                  className="save-button"
                  onClick={handleAddCategory}
                >
                  + Add Category
                </button>
                            </div>

            </div>

            {/* Export Category Order */}
            <div className="inventory-panel category-management">
              <div className="inventory-panel-heading">
                <h2>Export Category Order</h2>
                <span>PDF & Excel only</span>
              </div>

              <p className="welcome-text">
                Arrange how categories appear in your exported reports.
                This does not affect the Inventory page.
              </p>

              <div className="export-category-order-list">
                {exportCategoryOrder.map((category, index) => (
                  <div className="export-category-order-item" key={category}>
                    <span>{index + 1}.</span>

                    <span
                      className="category-color-dot"
                      style={{
                        backgroundColor: categoryColors[category] || '#64748b',
                      }}
                    />

                    <strong>{category}</strong>

                    <div className="export-order-actions">
                      <button
                        className="edit-button"
                        disabled={index === 0}
                        onClick={() => {
                          const newOrder = [...exportCategoryOrder]
                          ;[newOrder[index - 1], newOrder[index]] =
                            [newOrder[index], newOrder[index - 1]]
                          setExportCategoryOrder(newOrder)
                        }}
                      >
                        ↑
                      </button>

                      <button
                        className="edit-button"
                        disabled={index === exportCategoryOrder.length - 1}
                        onClick={() => {
                          const newOrder = [...exportCategoryOrder]
                          ;[newOrder[index], newOrder[index + 1]] =
                            [newOrder[index + 1], newOrder[index]]
                          setExportCategoryOrder(newOrder)
                        }}
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Cards */}
            <div className="categories-grid">
              {categories.map((category) => {
                const categoryItems = items.filter(
                  (item) => item.category === category
                )

                return (
                  <div className="inventory-panel" key={category}>

                    {/* Category Heading and Actions */}
                    <div className="inventory-panel-heading">

                      {editingCategory === category ? (
                        <div className="category-edit-form">
                          <input
                            type="text"
                            value={editedCategoryName}
                            onChange={(e) => setEditedCategoryName(e.target.value)}
                            autoFocus
                          />

                          <button
                            className="save-button"
                            onClick={() => handleEditCategory(category)}
                          >
                            Save
                          </button>

                          <button
                            className="cancel-button"
                            onClick={() => {
                              setEditingCategory(null)
                              setEditedCategoryName('')
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
  <h2>{category}</h2>
  <span>{categoryItems.length} items</span>

  <div className="category-color-control">
    <label>
      Export colour:
      <input
        type="color"
        value={categoryColors[category] || '#64748b'}
        onChange={(e) => {
          setCategoryColors((prev) => ({
            ...prev,
            [category]: e.target.value,
          }))
        }}
      />
    </label>
  </div>
</div>

                          <div className="category-actions">
                            <button
                              className="edit-button"
                              onClick={() => {
                                setEditingCategory(category)
                                setEditedCategoryName(category)
                              }}
                            >
                              Rename
                            </button>

                            <button
                              className="delete-button"
                              onClick={() => handleDeleteCategory(category)}
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}

                    </div>

                    {/* Category Items */}
                    {categoryItems.length === 0 ? (
                      <p className="category-empty">
                        No items in this category yet.
                      </p>
                    ) : (
                      <div className="category-item-list">
                        {categoryItems.map((item) => (
                          <div className="category-item" key={item.id}>
                            <div>
                              <h3>{item.name}</h3>
                              <p>{item.description || 'No description'}</p>
                            </div>

                            <span>Qty: {item.quantity}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      className="category-view-button"
                      onClick={() => handleCategoryClick(category)}
                    >
                      View in Inventory →
                    </button>

                  </div>
                )
              })}
            </div>

                    </section>
        )}

        {/* BACKUP & RESTORE */}
        {activePage === 'Backup & Restore' && (
          <section className="backup-page">
            <div className="page-heading">
              <div>
                <p className="welcome-label">DATA MANAGEMENT</p>
                <h1>Backup & Restore</h1>
                <p className="welcome-text">
                  Protect your inventory data and restore it whenever needed.
                </p>
              </div>
            </div>

            <div className="inventory-panel">
              <h2>Create Backup</h2>
              <p className="panel-description">
                Download your inventory, categories, activities, and images
                into one backup file.
              </p>

              <button
                className="save-button"
                onClick={handleBackup}
              >
                Download Backup
              </button>

<button
  className="save-button"
  onClick={handlePDFExport}
>
  Export Inventory as PDF
</button>

<button
  className="save-button"
  onClick={handleExcelExport}
>
  Export Inventory as Excel
</button>

            </div>

            <div className="inventory-panel">
              <h2>Restore Backup</h2>
              <p className="panel-description">
                Upload a previous backup file to restore your data.
                Your current data will be replaced.
              </p>

              <input
                type="file"
                accept=".json,application/json"
                onChange={handleRestore}
              />
            </div>
          </section>
        )}

            </main>
    </div>
  </>
  )
}

export default App
