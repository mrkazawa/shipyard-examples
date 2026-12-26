from django import forms

from .models import Note


class NoteForm(forms.ModelForm):
    """One field, `body`: required, and at most the column's 280 characters."""

    class Meta:
        model = Note
        fields = ["body"]
        widgets = {"body": forms.TextInput(attrs={"placeholder": "A note"})}
