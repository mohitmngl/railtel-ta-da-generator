import { useState, useEffect } from 'react'
import { getEmployees, saveEmployee, deleteEmployee } from '../data/storage'
import { Plus, Pencil, Trash2, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

const categories = [
  { value: 'field_engineer', label: 'Field Engineer' },
  { value: 'splicer', label: 'Splicer' },
  { value: 'helper', label: 'Helper' },
  { value: 'patroller', label: 'Patroller' },
]

export default function Employees({ selectedEmployeeId, onSelectEmployee }) {
  const [list, setList] = useState([])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    empCode: '', fullName: '', designation: '', placeOfPosting: '',
    dateOfJoining: '', dateOfBirth: '', category: 'field_engineer', active: true,
    mobile: '',
  })

  const load = () => setList(getEmployees())
  useEffect(() => { load() }, [])

  const resetForm = () => {
    setForm({ empCode: '', fullName: '', designation: '', placeOfPosting: '', dateOfJoining: '', dateOfBirth: '', category: 'field_engineer', active: true, mobile: '' })
    setEditing(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    saveEmployee({ ...form, id: editing?.id })
    resetForm()
    load()
    toast.success(editing ? 'Employee updated' : 'Employee added', {
      description: editing ? 'Changes saved successfully' : 'New employee created',
    })
  }

  const handleEdit = (emp) => {
    setEditing(emp)
    setForm({ ...emp })
  }

  const handleDelete = (id) => {
    if (window.confirm('Delete this employee?')) {
      deleteEmployee(id)
      load()
      if (selectedEmployeeId === id) onSelectEmployee('')
      toast.success('Employee deleted')
    }
  }

  return (
    <div className="space-y-6 animate-in">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Employee Management</h1>
        <p className="text-sm text-muted-foreground mt-1">Add, edit, and manage field staff and their posting details</p>
      </div>

      {/* Form Card */}
      <Card className="border border-border bg-surface">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            {editing ? <Pencil className="size-4 text-brand-600" /> : <Plus className="size-4 text-brand-600" />}
            {editing ? 'Edit Employee' : 'Add New Employee'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="emp-code">Employee Code <span className="text-destructive">*</span></Label>
                <Input id="emp-code" required value={form.empCode} onChange={e => setForm({ ...form, empCode: e.target.value })} placeholder="e.g. FE/RCIL/KOTA" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-name">Full Name <span className="text-destructive">*</span></Label>
                <Input id="emp-name" required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} placeholder="Full name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-desig">Designation <span className="text-destructive">*</span></Label>
                <Input id="emp-desig" required value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} placeholder="Designation" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-posting">Place of Posting <span className="text-destructive">*</span></Label>
                <Input id="emp-posting" required value={form.placeOfPosting} onChange={e => setForm({ ...form, placeOfPosting: e.target.value })} placeholder="e.g. GGC" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-doj">Date of Joining <span className="text-destructive">*</span></Label>
                <Input id="emp-doj" type="date" required value={form.dateOfJoining} onChange={e => setForm({ ...form, dateOfJoining: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-dob">Date of Birth <span className="text-destructive">*</span></Label>
                <Input id="emp-dob" type="date" required value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-mobile">Mobile Monthly <span className="text-xs text-muted-foreground font-normal">(Optional)</span></Label>
                <Input id="emp-mobile" type="number" value={form.mobile || ''} onChange={e => setForm({ ...form, mobile: e.target.value })} placeholder="Leave blank for default" />
                <p className="text-xs text-muted-foreground">If blank, the default rate from Rate Config is used.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-cat">Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger id="emp-cat">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 pt-6">
                <Checkbox id="emp-active" checked={form.active} onCheckedChange={(checked) => setForm({ ...form, active: checked })} />
                <Label htmlFor="emp-active" className="text-sm font-medium">Active</Label>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-6">
              <Button type="submit">{editing ? 'Update Employee' : 'Add Employee'}</Button>
              {editing && <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Employee List */}
      <Card className="border border-border bg-surface">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Employee List ({list.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {list.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="size-12 rounded-full bg-elevated flex items-center justify-center mb-3">
                <Users className="size-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">No employees added yet. Add your first employee above.</p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-6">
              <Table>
                <TableHeader>
                  <TableRow className="bg-elevated">
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Posting</TableHead>
                    <TableHead>DOJ</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.map(emp => (
                    <TableRow key={emp.id} className={emp.id === selectedEmployeeId ? 'bg-brand-50' : ''}>
                      <TableCell className="font-mono text-xs">{emp.empCode}</TableCell>
                      <TableCell className="font-medium">{emp.fullName}</TableCell>
                      <TableCell>{emp.designation}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-normal">
                          {categories.find(c => c.value === emp.category)?.label || emp.category}
                        </Badge>
                      </TableCell>
                      <TableCell>{emp.placeOfPosting}</TableCell>
                      <TableCell className="text-muted-foreground">{emp.dateOfJoining}</TableCell>
                      <TableCell>{emp.mobile ? `₹${Number(emp.mobile).toLocaleString('en-IN')}` : <span className="text-muted-foreground">--</span>}</TableCell>
                      <TableCell>
                        {emp.active ? (
                          <Badge variant="success">Yes</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-muted-foreground">No</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onSelectEmployee(emp.id)}
                            className="h-8"
                          >
                            {emp.id === selectedEmployeeId ? 'Selected' : 'Select'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleEdit(emp)}
                            aria-label={`Edit ${emp.fullName}`}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleDelete(emp.id)}
                            className="text-destructive hover:text-destructive"
                            aria-label={`Delete ${emp.fullName}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
